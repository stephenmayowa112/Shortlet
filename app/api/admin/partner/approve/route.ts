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

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();

    const body = await request.json();
    const { applicationId, action, notes, adminUserId } = body;

    if (!applicationId || !action || !['approved', 'rejected'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request parameters' }, { status: 400 });
    }

    // Verify admin user (should be done via session/token in production)
    if (adminUserId) {
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('id', adminUserId)
        .single();

      if (!profile || profile.role !== 'super_admin') {
        return NextResponse.json({ error: 'Forbidden: Super admin access required' }, { status: 403 });
      }
    }

    // Update partner profile verification status
    const { data: updatedProfile, error: updateError } = await supabase
      .from('partner_profiles')
      .update({
        verification_status: action,
        notes: notes || null
      })
      .eq('id', applicationId)
      .select('user_id, legal_name')
      .single();

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json({ error: 'Failed to update application status' }, { status: 500 });
    }

    // If approved, update user role to partner
    if (action === 'approved') {
      const { error: roleUpdateError } = await supabase
        .from('users')
        .update({ role: 'partner' })
        .eq('id', updatedProfile.user_id);

      if (roleUpdateError) {
        console.error('Role update error:', roleUpdateError);
        // Don't fail the whole request, but log it
      }
    }

    return NextResponse.json({
      success: true,
      message: `Application ${action} successfully`,
      applicationId
    }, { status: 200 });

  } catch (error) {
    console.error('Partner approval error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
