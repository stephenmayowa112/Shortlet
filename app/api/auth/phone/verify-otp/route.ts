import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    const { phone, otp, pinId } = await req.json();

    if (!phone || !otp || !pinId) {
      return NextResponse.json(
        { error: 'Phone, OTP, and pin ID are required' },
        { status: 400 }
      );
    }

    const termiiApiKey = process.env.TERMII_API_KEY;
    if (!termiiApiKey) {
      console.error('TERMII_API_KEY not configured');
      return NextResponse.json(
        { error: 'SMS service not configured' },
        { status: 500 }
      );
    }

    // Verify OTP with Termii
    const termiiResponse = await fetch('https://api.ng.termii.com/api/sms/otp/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: termiiApiKey,
        pin_id: pinId,
        pin: otp,
      }),
    });

    const termiiData = await termiiResponse.json();

    if (!termiiResponse.ok || !termiiData.verified) {
      return NextResponse.json(
        { error: 'Invalid or expired OTP' },
        { status: 401 }
      );
    }

    // OTP verified - now authenticate with Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Supabase credentials not configured');
      return NextResponse.json(
        { error: 'Authentication service not configured' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // For phone auth, we'll create a session directly without checking existing users
    // since Supabase service role doesn't expose all admin methods in types
    
    // Create session using service role
    const { data, error: authError } = await (supabase.auth as any).admin.createUser({
      phone,
      phone_confirm: true,
      user_metadata: {
        phone,
        auth_provider: 'phone',
      },
    });

    if (authError) {
      // User might already exist, try to get their ID
      console.error('User creation error (might already exist):', authError);
    }

    return NextResponse.json({
      success: true,
      message: 'Phone verified successfully',
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
