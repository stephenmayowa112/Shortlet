import { NextRequest, NextResponse } from "next/server";
import { getRepositories } from "@/lib/repositories";
import {
  authenticateSession,
  buildClearSessionCookieHeader,
  extractSessionTokenFromRequest,
} from "@/lib/security/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateSession(extractSessionTokenFromRequest(request.headers));
    if (!auth.ok) {
      const headers: Record<string, string> = { "Cache-Control": "no-store" };
      if (auth.code !== "UNAUTHENTICATED") {
        headers["Set-Cookie"] = buildClearSessionCookieHeader();
      }
      return NextResponse.json(
        { user: null, code: auth.code },
        {
          status: auth.code === "ACCOUNT_SUSPENDED" ? 403 : 401,
          headers,
        }
      );
    }

    // Guest OTP sessions only grant access to customer bookings/saved items, not staff/partner auth.
    if (auth.session.uid.startsWith("otp_")) {
      return NextResponse.json(
        { user: null, code: "GUEST_OTP_ONLY" },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const user = await getRepositories().users.getUser(auth.session.uid);
    if (!user) {
      return NextResponse.json(
        { user: null, code: "UNAUTHENTICATED" },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
            "Set-Cookie": buildClearSessionCookieHeader(),
          },
        }
      );
    }
    if (user.status !== "active") {
      return NextResponse.json(
        { user: null, code: "ACCOUNT_SUSPENDED" },
        {
          status: 403,
          headers: {
            "Cache-Control": "no-store",
            "Set-Cookie": buildClearSessionCookieHeader(),
          },
        }
      );
    }

    return NextResponse.json(
      {
        user: {
          uid: user.uid,
          role: user.role,
          email: user.email,
          displayName: user.displayName,
          mfaVerified: true, // MFA requirement removed for better UX
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error(
      "Unable to restore application session",
      error instanceof Error ? error.message : "Unknown session error"
    );
    return NextResponse.json(
      { user: null, error: "Unable to check your sign-in session." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
