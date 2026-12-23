"use client";

import Script from "next/script";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BrandMark } from "@/components/brand-mark";
import { PwaRegister } from "@/components/pwa-register";
import { Button } from "@/components/ui/button";
import { verifyGoogleIdToken, consumeStoredOauthChallenge } from "@/lib/google-id-token";
import {
  ALLOWED_EMAIL_DOMAIN,
  clearOauthReturnFromUrl,
  clearSsoSession,
  googleClientId,
  isLoopbackHost,
  makeSession,
  oauthReturnParams,
  readSsoSession,
  startGoogleSignIn,
  writeSsoSession,
  type SsoSession,
} from "@/lib/sso";
import { APP_VERSION } from "@/lib/version";

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        hosted_domain?: string;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        ux_mode?: "popup" | "redirect";
        context?: "signin" | "signup" | "use";
        itp_support?: boolean;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: { theme?: string; size?: string; width?: number; text?: string; locale?: string }
      ) => void;
      prompt: () => void;
      disableAutoSelect: () => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleAccounts;
  }
}

type SsoContextValue = {
  session: SsoSession;
  signOut: () => void;
};

const SsoContext = createContext<SsoContextValue | null>(null);

export function useSso() {
  const value = useContext(SsoContext);
  if (!value) {
    throw new Error("useSso must be used after sign-in");
  }
  return value;
}

export function SsoGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SsoSession | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const acceptSession = useCallback((next: SsoSession) => {
    writeSsoSession(next);
    setSession(next);
    setError("");
  }, []);

  const signOut = useCallback(() => {
    clearSsoSession();
    try {
      window.google?.accounts.id.disableAutoSelect();
    } catch {
      /* GIS may not be loaded */
    }
    setSession(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const returned = oauthReturnParams();
      if (returned?.error) {
        clearOauthReturnFromUrl();
        if (!cancelled) {
          setError(
            returned.error === "access_denied"
              ? `Sign-in cancelled. Use an @${ALLOWED_EMAIL_DOMAIN} Google Workspace account.`
              : "Google sign-in did not finish. Try again."
          );
          setSession(readSsoSession());
          setReady(true);
        }
        return;
      }
      if (returned?.idToken) {
        try {
          const challenge = consumeStoredOauthChallenge();
          const identity = await verifyGoogleIdToken(returned.idToken, {
            nonce: challenge.nonce,
            expectedState: challenge.state,
            returnedState: returned.state,
          });
          if (cancelled) return;
          clearOauthReturnFromUrl();
          acceptSession(
            makeSession({
              email: identity.email,
              name: identity.name,
              picture: identity.picture,
              source: "google",
            })
          );
        } catch (caught) {
          clearOauthReturnFromUrl();
          if (!cancelled) {
            setError(caught instanceof Error ? caught.message : "Google sign-in failed.");
            setSession(readSsoSession());
          }
        } finally {
          if (!cancelled) setReady(true);
        }
        return;
      }
      if (!cancelled) {
        setSession(readSsoSession());
        setReady(true);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [acceptSession]);

  const onGoogleCredential = useCallback(
    async (credential: string) => {
      setBusy(true);
      setError("");
      try {
        const identity = await verifyGoogleIdToken(credential);
        acceptSession(
          makeSession({
            email: identity.email,
            name: identity.name,
            picture: identity.picture,
            source: "google",
          })
        );
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Google sign-in failed.");
      } finally {
        setBusy(false);
      }
    },
    [acceptSession]
  );

  const value = useMemo(
    () => (session ? { session, signOut } : null),
    [session, signOut]
  );

  if (!ready) {
    return <SsoFrame>Checking company sign-in…</SsoFrame>;
  }

  if (!session || !value) {
    return (
      <SsoLogin
        busy={busy}
        error={error}
        onGoogleCredential={onGoogleCredential}
        onLocalPreview={() =>
          acceptSession(
            makeSession({
              email: `ops@${ALLOWED_EMAIL_DOMAIN}`,
              name: "Local preview",
              source: "local-preview",
            })
          )
        }
      />
    );
  }

  return <SsoContext.Provider value={value}>{children}</SsoContext.Provider>;
}

function SsoFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full items-center justify-center bg-[var(--ops-canvas)] px-4 py-8">
      <PwaRegister />
      <div className="w-full max-w-md rounded-2xl border border-slate-300 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <BrandMark />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-500">TECTIVE</p>
            <h1 className="mt-1 text-lg font-semibold text-slate-900">Field Test Operations</h1>
          </div>
        </div>
        <div className="mt-5 text-sm text-slate-700">{children}</div>
        <p className="mt-5 font-mono text-[11px] text-slate-500">v{APP_VERSION}</p>
      </div>
    </div>
  );
}

function SsoLogin({
  busy,
  error,
  onGoogleCredential,
  onLocalPreview,
}: {
  busy: boolean;
  error: string;
  onGoogleCredential: (credential: string) => Promise<void>;
  onLocalPreview: () => void;
}) {
  const clientId = googleClientId();
  const local = isLoopbackHost();
  const buttonHost = useRef<HTMLDivElement | null>(null);

  function setupGis() {
    if (!clientId || !window.google?.accounts.id) return;
    window.google.accounts.id.initialize({
      client_id: clientId,
      hosted_domain: ALLOWED_EMAIL_DOMAIN,
      auto_select: true,
      cancel_on_tap_outside: true,
      ux_mode: "popup",
      context: "signin",
      itp_support: true,
      callback: (response) => {
        if (response.credential) void onGoogleCredential(response.credential);
      },
    });
    if (!buttonHost.current) return;
    buttonHost.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonHost.current, {
      theme: "outline",
      size: "large",
      width: 320,
      text: "signin_with",
      locale: "en",
    });
  }

  return (
    <SsoFrame>
      {clientId ? (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={setupGis}
        />
      ) : null}
      <p>
        This hub is only for Tective. Sign in with your{" "}
        <span className="font-medium">@{ALLOWED_EMAIL_DOMAIN}</span> Google Workspace account.
      </p>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {busy ? <p className="mt-3 text-sm text-slate-600">Checking Google account…</p> : null}
      {clientId ? (
        <div className="mt-5 grid gap-3">
          <div ref={buttonHost} className="flex min-h-10 justify-center" />
          <Button
            className="w-full"
            disabled={busy}
            onClick={() => startGoogleSignIn()}
          >
            Sign in with Google
          </Button>
          <p className="text-xs text-slate-500">
            Safari on iPhone / iPad: use <span className="font-medium">Sign in with Google</span>.
            Personal Gmail accounts are refused.
          </p>
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Company SSO is not connected on this build yet. A Tective admin adds the Google client ID
          as GitHub Actions secret <span className="font-mono">GOOGLE_CLIENT_ID</span>, then
          publishes again.
        </p>
      )}
      {local ? (
        <div className="mt-4 grid gap-2">
          <Button variant="outline" className="w-full bg-white" onClick={onLocalPreview}>
            Continue as local preview
          </Button>
          <p className="text-xs text-slate-500">
            This computer only. Live GitHub Pages always requires an @{ALLOWED_EMAIL_DOMAIN} sign-in.
          </p>
        </div>
      ) : null}
    </SsoFrame>
  );
}
