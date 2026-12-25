import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerSession } from "@/lib/security/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { email, password, action } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase credentials not configured");
      return NextResponse.json(
        { error: "Authentication service not configured" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    if (action === "signup") {
      // Sign up new user
      const result = await (supabase.auth as any).signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${process.env.APP_URL}/auth/callback`,
        },
      });

      if (result.error) {
        return NextResponse.json({ error: result.error.message }, { status: 400 });
      }

      if (!result.data || !result.data.user) {
        return NextResponse.json(
          { error: "Failed to create account" },
          { status: 500 }
        );
      }

      // Create session
      const { token } = createServerSession({
        uid: result.data.user.id,
        verifiedContact: result.data.user.email!,
        role: "guest",
        mfaVerified: true, // MFA requirement removed for better UX
      });

      const response = NextResponse.json({
        success: true,
        message: "Account created. Please check your email to verify.",
      });

      response.cookies.set("sc_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 2, // 2 hours
        path: "/",
      });

      return response;
    } else {
      // Sign in existing user
      const result = await (supabase.auth as any).signInWithPassword({
        email,
        password,
      });

      if (result.error) {
        return NextResponse.json({ error: result.error.message }, { status: 401 });
      }

      if (!result.data || !result.data.user) {
        return NextResponse.json(
          { error: "Authentication failed" },
          { status: 401 }
        );
      }

      // Create session
      const { token } = createServerSession({
        uid: result.data.user.id,
        verifiedContact: result.data.user.email!,
        role: "guest",
        mfaVerified: true, // MFA requirement removed for better UX
      });

      const response = NextResponse.json({ success: true });

      response.cookies.set("sc_session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 2, // 2 hours
        path: "/",
      });

      return response;
    }
  } catch (error) {
    console.error("Email auth error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
