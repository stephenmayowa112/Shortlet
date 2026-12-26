import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface AddStaffRequest {
  displayName: string;
  email: string;
  role: 'operational_admin';
  adminUserId: string;
}

/**
 * POST /api/admin/staff/add
 * Add a new operational admin
 * Requires Super Admin
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as AddStaffRequest;
    const { displayName, email, role, adminUserId } = body;

    if (!displayName || !email || !role || !adminUserId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const repos = getRepositories();

    // Verify admin user
    const admin = await repos.users.getUser(adminUserId);
    if (!admin || admin.role !== 'super_admin') {
      return NextResponse.json(
        { error: 'Forbidden: Super admin access required' },
        { status: 403 }
      );
    }

    // Check if email already exists
    const existingUser = await repos.users.getUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 400 }
      );
    }

    // Create new staff account
    const newStaffUid = `staff_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newStaff: any = {
      uid: newStaffUid,
      email: email.trim().toLowerCase(),
      displayName,
      role,
      status: 'active',
      mfaEnforced: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await repos.users.saveUser(newStaff);

    // Log audit entry
    await repos.audit.append({
      actorUid: adminUserId,
      actorRole: 'super_admin',
      action: 'STAFF_ADDED',
      targetId: newStaffUid,
      targetType: 'user',
      reason: 'Staff account created',
      afterSummary: JSON.stringify({ displayName, email, role }),
    });

    return NextResponse.json({
      success: true,
      message: 'Staff account created',
      staff: newStaff,
    });
  } catch (error) {
    console.error('Add staff error:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
