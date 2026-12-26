import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';
import type { PartnerVerificationStatus } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ReviewPartnerRequest {
  partnerUid: string;
  status: PartnerVerificationStatus;
  reason: string;
  adminUserId: string;
}

/**
 * POST /api/admin/partners/review
 * Review partner KYC and update verification status
 * Requires Super Admin
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as ReviewPartnerRequest;
    const { partnerUid, status, reason, adminUserId } = body;

    if (!partnerUid || !status || !reason || !adminUserId) {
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

    // Get partner profile
    const partner = await repos.partners.getPartner(partnerUid);
    if (!partner) {
      return NextResponse.json(
        { error: 'Partner not found' },
        { status: 404 }
      );
    }

    // Update verification status by saving updated partner
    const updatedPartner = {
      ...partner,
      verificationStatus: status,
      reviewNotes: reason,
      updatedAt: new Date().toISOString(),
    };
    await repos.partners.savePartner(updatedPartner);

    // If approved, update user role to partner
    if (status === 'approved') {
      const user = await repos.users.getUser(partnerUid);
      if (user) {
        await repos.users.saveUser({
          ...user,
          role: 'partner',
          updatedAt: new Date().toISOString(),
        });
      }
    }

    // Log audit entry
    await repos.audit.append({
      actorUid: adminUserId,
      actorRole: 'super_admin',
      action: `PARTNER_${status.toUpperCase()}`,
      targetId: partnerUid,
      targetType: 'partner',
      reason,
      beforeSummary: JSON.stringify({ verificationStatus: partner.verificationStatus }),
      afterSummary: JSON.stringify({ verificationStatus: updatedPartner.verificationStatus }),
    });

    return NextResponse.json({
      success: true,
      message: `Partner ${status}`,
      partnerUid,
    });
  } catch (error) {
    console.error('Partner review error:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
