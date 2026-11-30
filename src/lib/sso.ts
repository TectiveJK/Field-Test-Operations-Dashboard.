export const ALLOWED_EMAIL_DOMAIN = "tective.nl";
export const SSO_STORAGE_KEY = "tective-ftod-sso-v1";
export const SSO_NONCE_KEY = "tective-ftod-sso-nonce";
export const SSO_STATE_KEY = "tective-ftod-sso-state";
export const SESSION_MS = 14 * 24 * 60 * 60 * 1000;

export type SsoSource = "google" | "local-preview";

export type SsoSession = {
  email: string;
  name: string;
  picture: string;
  signedInAt: string;
  expiresAt: string;
  source: SsoSource;
};

export function googleClientId() {
  return (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "").trim();
}

export function isLoopbackHost() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "127.0.0.1" || host === "localhost" || host === "[::1]";
}

export function isAllowedEmail(email: string) {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf("@");
  if (at <= 0) return false;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  return Boolean(local) && domain === ALLOWED_EMAIL_DOMAIN;
}

export function redirectUri() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${window.location.origin}${base}/`;
}

export function readSsoSession(): SsoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SSO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SsoSession>;
    if (typeof parsed.email !== "string" || !isAllowedEmail(parsed.email)) return null;
    if (parsed.source !== "google" && parsed.source !== "local-preview") return null;
    if (typeof parsed.expiresAt !== "string") return null;
    if (Date.parse(parsed.expiresAt) <= Date.now()) {
      window.localStorage.removeItem(SSO_STORAGE_KEY);
      return null;
    }
    if (parsed.source === "local-preview" && !isLoopbackHost()) {
      window.localStorage.removeItem(SSO_STORAGE_KEY);
      return null;
    }
    return {
      email: parsed.email.trim().toLowerCase(),
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : parsed.email,
      picture: typeof parsed.picture === "string" ? parsed.picture : "",
      signedInAt: typeof parsed.signedInAt === "string" ? parsed.signedInAt : new Date().toISOString(),
      expiresAt: parsed.expiresAt,
      source: parsed.source,
    };
  } catch {
    return null;
  }
}

export function writeSsoSession(session: SsoSession) {
  window.localStorage.setItem(SSO_STORAGE_KEY, JSON.stringify(session));
}

export function clearSsoSession() {
  window.localStorage.removeItem(SSO_STORAGE_KEY);
  window.sessionStorage.removeItem(SSO_NONCE_KEY);
  window.sessionStorage.removeItem(SSO_STATE_KEY);
}

export function makeSession(input: {
  email: string;
  name?: string;
  picture?: string;
  source: SsoSource;
}): SsoSession {
  const email = input.email.trim().toLowerCase();
  const now = new Date();
  return {
    email,
    name: input.name?.trim() || email,
    picture: input.picture?.trim() || "",
    signedInAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_MS).toISOString(),
    source: input.source,
  };
}

function randomValue() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/g, "");
}

export function startGoogleSignIn() {
  const clientId = googleClientId();
  if (!clientId) {
    throw new Error("Google SSO is not configured.");
  }
  const nonce = randomValue();
  const state = randomValue();
  window.sessionStorage.setItem(SSO_NONCE_KEY, nonce);
  window.sessionStorage.setItem(SSO_STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "id_token",
    scope: "openid email profile",
    nonce,
    state,
    hd: ALLOWED_EMAIL_DOMAIN,
    prompt: "select_account",
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export function oauthReturnParams() {
  if (typeof window === "undefined") return null;
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const query = new URLSearchParams(window.location.search);
  const idToken = hash.get("id_token") || query.get("id_token");
  const state = hash.get("state") || query.get("state");
  const error = hash.get("error") || query.get("error");
  const errorDescription = hash.get("error_description") || query.get("error_description");
  if (!idToken && !error) return null;
  return { idToken, state, error, errorDescription };
}

export function clearOauthReturnFromUrl() {
  const url = new URL(window.location.href);
  url.hash = "";
  url.searchParams.delete("id_token");
  url.searchParams.delete("state");
  url.searchParams.delete("error");
  url.searchParams.delete("error_description");
  url.searchParams.delete("authuser");
  url.searchParams.delete("prompt");
  window.history.replaceState(window.history.state, "", url.toString());
}
