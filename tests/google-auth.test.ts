import assert from "node:assert/strict";
import { authenticateSession, createServerSession, extractSessionTokenFromRequest } from "../lib/security/session";
import {
  createGoogleOAuthTransaction,
  decodeGoogleOAuthTransaction,
  encodeGoogleOAuthTransaction,
  getGoogleCodeChallenge,
  GoogleAuthError,
  isGoogleAuthoritativeEmail,
  provisionGoogleUser,
  timingSafeStringEqual,
} from "../lib/security/google-oauth";
import { resetRepositoriesForTests } from "../lib/repositories";
import { GET as googleOAuthStartGet } from "../app/api/auth/google/start/route";

async function runTests() {
  const repositories = resetRepositoriesForTests();
  const now = new Date("2026-12-20T12:00:00.000Z");

  const transaction = createGoogleOAuthTransaction(now.getTime());
  const decoded = decodeGoogleOAuthTransaction(
    encodeGoogleOAuthTransaction(transaction),
    now.getTime()
  );
  assert.deepEqual(decoded, transaction);
  assert.equal(getGoogleCodeChallenge(transaction.codeVerifier).length, 43);
  assert.equal(
    decodeGoogleOAuthTransaction(
      encodeGoogleOAuthTransaction(transaction),
      now.getTime() + 10 * 60 * 1000 + 1
    ),
    null
  );
  assert.equal(timingSafeStringEqual(transaction.state, transaction.state), true);
  assert.equal(timingSafeStringEqual(transaction.state, "different"), false);
  console.log("PASS [unit]: Google OAuth transaction expiry, PKCE challenge, and constant-time state comparison");

  process.env.GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com";
  process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";
  process.env.GOOGLE_REDIRECT_URI = "http://localhost:3000/api/auth/google/callback";
  const startResponse = await googleOAuthStartGet();
  assert.equal(startResponse.status, 307);
  const authorizationUrl = new URL(startResponse.headers.get("location") ?? "");
  assert.equal(authorizationUrl.origin, "https://accounts.google.com");
  assert.equal(authorizationUrl.searchParams.get("code_challenge_method"), "S256");
  assert.ok(authorizationUrl.searchParams.get("state"));
  assert.ok(authorizationUrl.searchParams.get("nonce"));
  assert.ok(authorizationUrl.searchParams.get("code_challenge"));
  assert.ok(startResponse.headers.get("set-cookie")?.includes("HttpOnly"));
  console.log("PASS [route]: Google authorization redirect includes PKCE, state, nonce, and an HttpOnly state cookie");

  const customer = await provisionGoogleUser(
    {
      sub: "google-customer-1",
      email: "Customer@Gmail.com",
      emailVerified: true,
      displayName: "Google Customer",
    },
    repositories,
    now
  );
  assert.equal(customer.uid, "google-customer-1");
  assert.equal(customer.email, "customer@gmail.com");
  assert.equal(customer.role, "customer");

  await repositories.users.saveUser({
    uid: "staff-user-1",
    role: "operational_admin",
    status: "active",
    displayName: "Staff User",
    email: "staff@shortletconnect.ng",
    mfaEnforced: true,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
  const linkedStaff = await provisionGoogleUser(
    {
      sub: "google-staff-1",
      email: "staff@shortletconnect.ng",
      emailVerified: true,
      displayName: "Staff Google Account",
      hostedDomain: "shortletconnect.ng",
    },
    repositories,
    now
  );
  assert.equal(linkedStaff.uid, "staff-user-1");
  assert.equal(linkedStaff.role, "operational_admin");
  assert.equal(linkedStaff.mfaEnforced, true);

  await repositories.users.saveUser({
    uid: "external-user-1",
    role: "partner",
    status: "active",
    displayName: "External User",
    email: "user@example.net",
    mfaEnforced: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
  await assert.rejects(
    provisionGoogleUser(
      {
        sub: "google-external-1",
        email: "user@example.net",
        emailVerified: true,
      },
      repositories,
      now
    ),
    (error: unknown) =>
      error instanceof GoogleAuthError && error.code === "EMAIL_LINK_REQUIRES_GOOGLE"
  );

  await repositories.users.saveUser({
    uid: "suspended-user-1",
    role: "customer",
    status: "suspended",
    displayName: "Suspended User",
    email: "suspended@gmail.com",
    mfaEnforced: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
  await assert.rejects(
    provisionGoogleUser(
      {
        sub: "google-suspended-1",
        email: "suspended@gmail.com",
        emailVerified: true,
      },
      repositories,
      now
    ),
    (error: unknown) => error instanceof GoogleAuthError && error.code === "ACCOUNT_INACTIVE"
  );
  assert.equal(isGoogleAuthoritativeEmail("staff@shortletconnect.ng", "shortletconnect.ng"), true);
  assert.equal(isGoogleAuthoritativeEmail("user@example.net"), false);
  console.log("PASS [unit]: Google account creation defaults to customer, preserves provisioned roles, and blocks unsafe account linking");

  const staffSession = createServerSession({
    uid: "staff-user-1",
    role: "operational_admin",
    verifiedContact: "staff@shortletconnect.ng",
  });
  await repositories.users.saveUser({
    ...linkedStaff,
    role: "customer",
    updatedAt: now.toISOString(),
  });
  const roleChangedSession = await authenticateSession(staffSession.token);
  assert.equal(roleChangedSession.ok, false);
  if (!roleChangedSession.ok) assert.equal(roleChangedSession.code, "REVOKED");

  const deletedUserSession = createServerSession({
    uid: "deleted-google-user",
    role: "customer",
    verifiedContact: "deleted@gmail.com",
  });
  const missingUserSession = await authenticateSession(deletedUserSession.token);
  assert.equal(missingUserSession.ok, false);
  if (!missingUserSession.ok) assert.equal(missingUserSession.code, "REVOKED");

  const cookieFallback = extractSessionTokenFromRequest(
    new Headers({
      authorization: "Bearer ",
      cookie: "sc_session=google-session-token",
    })
  );
  assert.equal(cookieFallback, "google-session-token");
  console.log("PASS [integration]: deleted/role-changed accounts are rejected and empty bearer headers fall back to HttpOnly cookies");
}

runTests().catch((error) => {
  console.error("GOOGLE AUTH TEST FAILURE:", error);
  process.exit(1);
});
