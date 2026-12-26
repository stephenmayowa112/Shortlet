import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase is not configured');
  }
  
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();

    // Get userId from query params
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId parameter required' }, { status: 400 });
    }

    // Get partner application status
    const { data: profile, error: profileError } = await supabase
      .from('partner_profiles')
      .select('id, verification_status, notes, created_at')
      .eq('user_id', userId)
      .single();

    if (profileError) {
      if (profileError.code === 'PGRST116') {
        return NextResponse.json({ status: 'not_found' }, { status: 200 });
      }
      return NextResponse.json({ error: 'Failed to fetch application status' }, { status: 500 });
    }

    return NextResponse.json({
      status: profile.verification_status,
      notes: profile.notes,
      appliedAt: profile.created_at,
      applicationId: profile.id
    }, { status: 200 });

  } catch (error) {
    console.error('Application status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
