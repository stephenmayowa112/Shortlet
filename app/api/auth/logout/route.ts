import { NextRequest, NextResponse } from "next/server";
import { buildClearSessionCookieHeader, verifyMutationOrigin } from "@/lib/security/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request.headers)) {
    return NextResponse.json({ error: "Cross-origin sign-out is not allowed." }, { status: 403 });
  }

  const response = NextResponse.json({ signedOut: true });
  response.headers.append("Set-Cookie", buildClearSessionCookieHeader());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
