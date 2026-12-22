import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

type Provider = 'apple' | 'facebook' | 'twitter';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await context.params;

    // Validate provider
    const validProviders: Provider[] = ['apple', 'facebook', 'twitter'];
    if (!validProviders.includes(provider as Provider)) {
      return NextResponse.json(
        { error: 'Invalid provider' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('Supabase credentials not configured');
      return NextResponse.json(
        { error: 'Authentication service not configured' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Initiate OAuth flow
    const { data, error } = await (supabase.auth as any).signInWithOAuth({
      provider: provider as Provider,
      options: {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://www.shortlectconnect.ng'}/auth/callback`,
      },
    });

    if (error) {
      console.error(`${provider} OAuth error:`, error);
      return NextResponse.json(
        { error: `Failed to initiate ${provider} sign-in` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: data.url,
    });

  } catch (error) {
    console.error('OAuth error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
