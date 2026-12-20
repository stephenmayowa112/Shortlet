import { NextResponse } from "next/server";
import { CodeChallengeMethod } from "google-auth-library";
import {
  createGoogleOAuthClient,
  createGoogleOAuthTransaction,
  encodeGoogleOAuthTransaction,
  getGoogleCodeChallenge,
  getGoogleOAuthConfig,
  GOOGLE_OAUTH_STATE_COOKIE,
} from "@/lib/security/google-oauth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const config = getGoogleOAuthConfig();
    const transaction = createGoogleOAuthTransaction();
    const client = createGoogleOAuthClient(config);
    const authorizationUrl = client.generateAuthUrl({
      access_type: "online",
      code_challenge: getGoogleCodeChallenge(transaction.codeVerifier),
      code_challenge_method: CodeChallengeMethod.S256,
      nonce: transaction.nonce,
      prompt: "select_account",
      scope: ["openid", "email", "profile"],
      state: transaction.state,
    });

    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set({
      name: GOOGLE_OAUTH_STATE_COOKIE,
      value: encodeGoogleOAuthTransaction(transaction),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/google/callback",
      maxAge: 600,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error(
      "Unable to start Google OAuth",
      error instanceof Error ? error.message : "Unknown configuration error"
    );
    return NextResponse.json(
      { error: "Google sign-in is not configured. Check the server-side OAuth settings." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
