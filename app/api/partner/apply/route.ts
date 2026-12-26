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

    const formData = await request.formData();
    
    const userId = formData.get('userId') as string;
    const legalName = formData.get('legalName') as string;
    const businessType = formData.get('businessType') as string;
    const phoneNumber = formData.get('phoneNumber') as string;
    const idFile = formData.get('idFile') as File;
    const bankName = formData.get('bankName') as string;
    const accountNumber = formData.get('accountNumber') as string;
    const accountName = formData.get('accountName') as string;

    // Validate required fields
    if (!userId || !legalName || !businessType || !phoneNumber || !idFile || !bankName || !accountNumber || !accountName) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    // Check if user already has a partner application
    const { data: existingProfile } = await supabase
      .from('partner_profiles')
      .select('id, verification_status')
      .eq('user_id', userId)
      .single();

    if (existingProfile) {
      return NextResponse.json(
        { error: 'You already have a partner application', status: existingProfile.verification_status },
        { status: 400 }
      );
    }

    // Upload ID document to Supabase Storage
    const fileExt = idFile.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `partner-ids/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, idFile, {
        contentType: idFile.type,
        upsert: false
      });

    if (uploadError) {
      console.error('File upload error:', uploadError);
      return NextResponse.json({ error: 'Failed to upload ID document' }, { status: 500 });
    }

    // Create partner profile with pending status
    const { data: profile, error: profileError } = await supabase
      .from('partner_profiles')
      .insert({
        user_id: userId,
        legal_name: legalName,
        business_type: businessType,
        phone_number: phoneNumber,
        id_document_path: filePath,
        bank_name: bankName,
        account_number: accountNumber,
        account_name: accountName,
        verification_status: 'pending',
        notes: null
      })
      .select()
      .single();

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Clean up uploaded file
      await supabase.storage.from('documents').remove([filePath]);
      return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Application submitted successfully',
      applicationId: profile.id
    }, { status: 201 });

  } catch (error) {
    console.error('Partner application error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
