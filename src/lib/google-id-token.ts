import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import {
  ALLOWED_EMAIL_DOMAIN,
  googleClientId,
  isAllowedEmail,
  SSO_NONCE_KEY,
  SSO_STATE_KEY,
} from "@/lib/sso";

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export type GoogleIdentity = {
  email: string;
  name: string;
  picture: string;
};

function claimString(payload: JWTPayload, key: string) {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

export function tectiveAccountFromPayload(payload: JWTPayload): GoogleIdentity {
  const email = claimString(payload, "email").trim().toLowerCase();
  const hd = claimString(payload, "hd").trim().toLowerCase();
  if (payload.email_verified !== true) {
    throw new Error("That Google account is not a verified Tective mailbox.");
  }
  if (!isAllowedEmail(email)) {
    throw new Error(`Only @${ALLOWED_EMAIL_DOMAIN} Google accounts can open this hub.`);
  }
  if (hd !== ALLOWED_EMAIL_DOMAIN) {
    throw new Error(
      `Sign in with your Tective Google Workspace account (@${ALLOWED_EMAIL_DOMAIN}), not a personal Gmail.`
    );
  }
  return {
    email,
    name: claimString(payload, "name") || email,
    picture: claimString(payload, "picture"),
  };
}

export async function verifyGoogleIdToken(
  token: string,
  options: { nonce?: string | null; expectedState?: string | null; returnedState?: string | null } = {}
): Promise<GoogleIdentity> {
  const audience = googleClientId();
  if (!audience) {
    throw new Error("Google SSO is not configured.");
  }
  if (options.expectedState) {
    if (!options.returnedState || options.returnedState !== options.expectedState) {
      throw new Error("Sign-in was interrupted. Try Google again.");
    }
  }
  const { payload } = await jwtVerify(token, JWKS, {
    audience,
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    clockTolerance: 60,
  });
  if (options.nonce && payload.nonce !== options.nonce) {
    throw new Error("Sign-in was interrupted. Try Google again.");
  }
  return tectiveAccountFromPayload(payload);
}

export function consumeStoredOauthChallenge() {
  const nonce = window.sessionStorage.getItem(SSO_NONCE_KEY);
  const state = window.sessionStorage.getItem(SSO_STATE_KEY);
  window.sessionStorage.removeItem(SSO_NONCE_KEY);
  window.sessionStorage.removeItem(SSO_STATE_KEY);
  return { nonce, state };
}
