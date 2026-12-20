import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { getRepositories } from "@/lib/repositories";
import type { RepositoryBundle, StoredUserAccount } from "@/lib/repositories/types";

export const GOOGLE_OAUTH_STATE_COOKIE = "sc_google_oauth_state";
export const GOOGLE_OAUTH_CALLBACK_PATH = "/api/auth/google/callback";
const OAUTH_TRANSACTION_TTL_MS = 10 * 60 * 1000;

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleOAuthTransaction {
  state: string;
  nonce: string;
  codeVerifier: string;
  createdAtMs: number;
}

export interface GoogleOAuthIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  hostedDomain?: string;
}

export type GoogleAuthErrorCode =
  | "INVALID_IDENTITY"
  | "EMAIL_LINK_REQUIRES_GOOGLE"
  | "ACCOUNT_INACTIVE"
  | "ACCOUNT_IDENTITY_CONFLICT";

export class GoogleAuthError extends Error {
  constructor(readonly code: GoogleAuthErrorCode) {
    super(code);
    this.name = "GoogleAuthError";
  }
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  const rawRedirectUri = process.env.GOOGLE_REDIRECT_URI?.trim() ?? "";
  if (
    !clientId ||
    !clientSecret ||
    !rawRedirectUri ||
    clientId.includes("replace_with") ||
    clientSecret.includes("replace_with")
  ) {
    throw new Error(
      "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI must be configured."
    );
  }

  const redirect = new URL(rawRedirectUri);
  if (
    !["http:", "https:"].includes(redirect.protocol) ||
    redirect.pathname !== GOOGLE_OAUTH_CALLBACK_PATH ||
    redirect.search ||
    redirect.hash ||
    redirect.username ||
    redirect.password
  ) {
    throw new Error(
      `GOOGLE_REDIRECT_URI must be an absolute URL ending in ${GOOGLE_OAUTH_CALLBACK_PATH}.`
    );
  }
  if (process.env.NODE_ENV === "production" && redirect.protocol !== "https:") {
    throw new Error("GOOGLE_REDIRECT_URI must use HTTPS in production.");
  }

  return { clientId, clientSecret, redirectUri: redirect.toString() };
}

export function createGoogleOAuthClient(config = getGoogleOAuthConfig()): OAuth2Client {
  return new OAuth2Client(config.clientId, config.clientSecret, config.redirectUri);
}

export function createGoogleOAuthTransaction(nowMs = Date.now()): GoogleOAuthTransaction {
  return {
    state: randomBytes(32).toString("base64url"),
    nonce: randomBytes(32).toString("base64url"),
    codeVerifier: randomBytes(32).toString("base64url"),
    createdAtMs: nowMs,
  };
}

export function getGoogleCodeChallenge(codeVerifier: string): string {
  return createHash("sha256").update(codeVerifier).digest("base64url");
}

export function encodeGoogleOAuthTransaction(transaction: GoogleOAuthTransaction): string {
  return Buffer.from(JSON.stringify(transaction), "utf8").toString("base64url");
}

export function decodeGoogleOAuthTransaction(
  encoded: string,
  nowMs = Date.now()
): GoogleOAuthTransaction | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<GoogleOAuthTransaction>;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.codeVerifier !== "string" ||
      typeof parsed.createdAtMs !== "number" ||
      ![parsed.state, parsed.nonce, parsed.codeVerifier].every((value) =>
        /^[A-Za-z0-9_-]{43}$/.test(value)
      ) ||
      parsed.createdAtMs > nowMs + 30_000 ||
      nowMs - parsed.createdAtMs > OAUTH_TRANSACTION_TTL_MS
    ) {
      return null;
    }
    return parsed as GoogleOAuthTransaction;
  } catch {
    return null;
  }
}

export function timingSafeStringEqual(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left, "utf8");
  const rightBytes = Buffer.from(right, "utf8");
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function isGoogleAuthoritativeEmail(email: string, hostedDomain?: string): boolean {
  const domain = email.trim().toLowerCase().split("@").pop();
  if (domain === "gmail.com") return true;
  return Boolean(domain && hostedDomain?.trim().toLowerCase() === domain);
}

export async function provisionGoogleUser(
  identity: GoogleOAuthIdentity,
  repositories: RepositoryBundle = getRepositories(),
  now = new Date()
): Promise<StoredUserAccount> {
  const uid = identity.sub.trim();
  const email = identity.email.trim().toLowerCase();
  if (
    !identity.emailVerified ||
    !uid ||
    uid.length > 255 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new GoogleAuthError("INVALID_IDENTITY");
  }

  const [byUid, byEmail] = await Promise.all([
    repositories.users.getUser(uid),
    repositories.users.getUserByEmail(email),
  ]);
  if (byUid && byEmail && byUid.uid !== byEmail.uid) {
    throw new GoogleAuthError("ACCOUNT_IDENTITY_CONFLICT");
  }
  if (!byUid && byEmail && !isGoogleAuthoritativeEmail(email, identity.hostedDomain)) {
    throw new GoogleAuthError("EMAIL_LINK_REQUIRES_GOOGLE");
  }

  const existing = byUid ?? byEmail;
  if (existing && existing.status !== "active") {
    throw new GoogleAuthError("ACCOUNT_INACTIVE");
  }

  const nowIso = now.toISOString();
  const user: StoredUserAccount = existing
    ? {
        ...existing,
        role: existing.role === "guest" ? "customer" : existing.role,
        displayName: identity.displayName?.trim().slice(0, 120) || existing.displayName,
        email,
        updatedAt: nowIso,
      }
    : {
        uid,
        role: "customer",
        status: "active",
        displayName: identity.displayName?.trim().slice(0, 120) || email.split("@")[0],
        email,
        mfaEnforced: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  await repositories.users.saveUser(user);
  return user;
}
