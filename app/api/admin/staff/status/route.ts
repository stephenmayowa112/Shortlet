import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface UpdateStaffStatusRequest {
  staffUid: string;
  status: 'active' | 'suspended' | 'deactivated';
  reason: string;
  adminUserId: string;
}

/**
 * POST /api/admin/staff/status
 * Update staff account status
 * Requires Super Admin
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as UpdateStaffStatusRequest;
    const { staffUid, status, reason, adminUserId } = body;

    if (!staffUid || !status || !reason || !adminUserId) {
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

    // Get staff member
    const staff = await repos.users.getUser(staffUid);
    if (!staff) {
      return NextResponse.json(
        { error: 'Staff member not found' },
        { status: 404 }
      );
    }

    // Update status using setStatus
    await repos.users.setStatus(staffUid, status);

    // Log audit entry
    await repos.audit.append({
      actorUid: adminUserId,
      actorRole: 'super_admin',
      action: 'STAFF_STATUS_UPDATED',
      targetId: staffUid,
      targetType: 'user',
      reason,
      beforeSummary: JSON.stringify({ status: staff.status }),
      afterSummary: JSON.stringify({ status }),
    });

    return NextResponse.json({
      success: true,
      message: `Staff status updated to ${status}`,
      staffUid,
    });
  } catch (error) {
    console.error('Update staff status error:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
