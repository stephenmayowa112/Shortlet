import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Normalize phone number (ensure it starts with +234 for Nigeria)
    const normalizedPhone = phone.startsWith('+') 
      ? phone 
      : phone.startsWith('0') 
        ? `+234${phone.slice(1)}` 
        : `+234${phone}`;

    // Validate Nigerian phone format
    if (!normalizedPhone.match(/^\+234[7-9][0-1]\d{8}$/)) {
      return NextResponse.json(
        { error: 'Invalid Nigerian phone number format' },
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

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Send OTP via Termii
    const termiiResponse = await fetch('https://api.ng.termii.com/api/sms/otp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: termiiApiKey,
        message_type: 'NUMERIC',
        to: normalizedPhone,
        from: 'ShortletCo',
        channel: 'generic',
        pin_attempts: 3,
        pin_time_to_live: 5, // 5 minutes
        pin_length: 6,
        pin_placeholder: '< 1234 >',
        message_text: 'Your Shortlet Connect verification code is < 1234 >. Valid for 5 minutes.',
        pin_type: 'NUMERIC',
      }),
    });

    const termiiData = await termiiResponse.json();

    if (!termiiResponse.ok) {
      console.error('Termii API error:', termiiData);
      return NextResponse.json(
        { error: 'Failed to send OTP' },
        { status: 500 }
      );
    }

    // Store OTP pin_id in response for verification
    return NextResponse.json({
      success: true,
      pinId: termiiData.pinId,
      phone: normalizedPhone,
      message: 'OTP sent successfully',
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
