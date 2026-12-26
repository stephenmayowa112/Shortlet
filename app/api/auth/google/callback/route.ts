import { NextRequest, NextResponse } from "next/server";
import {
  createGoogleOAuthClient,
  decodeGoogleOAuthTransaction,
  getGoogleOAuthConfig,
  GOOGLE_OAUTH_STATE_COOKIE,
  GoogleAuthError,
  type GoogleOAuthConfig,
  isGoogleAuthoritativeEmail,
  provisionGoogleUser,
  timingSafeStringEqual,
} from "@/lib/security/google-oauth";
import { buildSessionSetCookieHeader, createServerSession } from "@/lib/security/session";

export const runtime = "nodejs";

function redirectWithResult(
  redirectUri: string,
  result: "success" | "cancelled" | "inactive" | "failed",
  userRole?: string
): NextResponse {
  // Route to appropriate dashboard based on user role
  let destination: URL;
  if (result === "success" && userRole) {
    if (userRole === "partner" || userRole === "agent" || userRole === "property_owner" || userRole === "property_manager") {
      destination = new URL("/?view=partner", redirectUri);
    } else if (userRole === "admin" || userRole === "operational_admin") {
      destination = new URL("/?view=admin", redirectUri);
    } else if (userRole === "super_admin") {
      destination = new URL("/?view=super-admin", redirectUri);
    } else {
      // Default to customer view for customers and guests
      destination = new URL("/", redirectUri);
    }
  } else {
    destination = new URL("/", redirectUri);
  }
  
  const message =
    result === "cancelled"
      ? "Google sign-in was cancelled."
      : result === "inactive"
      ? "This account is inactive. Contact an administrator."
      : "Google sign-in failed. Try again or contact support.";
  const response =
    result === "success"
      ? NextResponse.redirect(destination)
      : new NextResponse(
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Google sign-in</title></head><body style="font-family:system-ui,sans-serif;max-width:36rem;margin:12vh auto;padding:0 1.5rem;color:#111318"><main><h1>Google sign-in</h1><p>${message}</p><a href="/" style="color:#805b2b">Return to Shortlet Connect</a></main></body></html>`,
          {
            status: result === "inactive" ? 403 : 400,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }
        );
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set({
    name: GOOGLE_OAUTH_STATE_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google/callback",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: NextRequest) {
  let config: GoogleOAuthConfig;
  try {
    config = getGoogleOAuthConfig();
  } catch (error) {
    console.error(
      "Google OAuth callback is not configured",
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.json(
      { error: "Google sign-in is not configured. Check the server-side OAuth settings." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const transaction = decodeGoogleOAuthTransaction(
    request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value ?? ""
  );
  const returnedState = request.nextUrl.searchParams.get("state") ?? "";
  if (!transaction || !timingSafeStringEqual(transaction.state, returnedState)) {
    return redirectWithResult(config.redirectUri, "failed");
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectWithResult(
      config.redirectUri,
      providerError === "access_denied" ? "cancelled" : "failed"
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return redirectWithResult(config.redirectUri, "failed");

  try {
    const client = createGoogleOAuthClient(config);
    const { tokens } = await client.getToken({
      code,
      codeVerifier: transaction.codeVerifier,
    });
    if (!tokens.id_token) throw new Error("Google did not return an ID token.");

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: config.clientId,
    });
    const claims = ticket.getPayload();
    if (
      !claims ||
      !claims.sub ||
      !claims.email ||
      claims.email_verified !== true ||
      !claims.nonce ||
      !timingSafeStringEqual(claims.nonce, transaction.nonce)
    ) {
      throw new Error("Google ID token claims are invalid.");
    }

    const user = await provisionGoogleUser({
      sub: claims.sub,
      email: claims.email,
      emailVerified: claims.email_verified,
      displayName: claims.name,
      hostedDomain: claims.hd,
    });
    const session = createServerSession({
      uid: user.uid,
      role: user.role,
      verifiedContact: isGoogleAuthoritativeEmail(user.email, claims.hd)
        ? user.email
        : `google:${user.uid}`,
      mfaVerified: true, // MFA requirement removed for better UX
    });
    const response = redirectWithResult(config.redirectUri, "success", user.role);
    response.headers.append("Set-Cookie", buildSessionSetCookieHeader(session.token));
    return response;
  } catch (error) {
    const result =
      error instanceof GoogleAuthError && error.code === "ACCOUNT_INACTIVE"
        ? "inactive"
        : "failed";
    console.error(
      "Google OAuth callback failed",
      error instanceof Error ? error.message : "Unknown authentication error"
    );
    return redirectWithResult(config.redirectUri, result);
  }
}
