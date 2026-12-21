import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerSession } from "@/lib/security/session";

export const runtime = "nodejs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { email, password, action } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (action === "signup") {
      // Sign up new user
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${process.env.APP_URL}/auth/callback`,
        },
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (!data.user) {
        return NextResponse.json(
          { error: "Failed to create account" },
          { status: 500 }
        );
      }

      // Create session
      const response = NextResponse.json({
        success: true,
        message: "Account created. Please check your email to verify.",
      });

      await createServerSession(response, {
        uid: data.user.id,
        email: data.user.email!,
        role: "guest", // Default role
        displayName: data.user.user_metadata?.name || email.split("@")[0],
        mfaVerified: false,
      });

      return response;
    } else {
      // Sign in existing user
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }

      if (!data.user) {
        return NextResponse.json(
          { error: "Authentication failed" },
          { status: 401 }
        );
      }

      // Create session
      const response = NextResponse.json({ success: true });

      await createServerSession(response, {
        uid: data.user.id,
        email: data.user.email!,
        role: "guest", // Will be upgraded based on user record
        displayName: data.user.user_metadata?.name || email.split("@")[0],
        mfaVerified: false,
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
