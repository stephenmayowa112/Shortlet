/**
 * API call utilities for marketplace operations
 * These functions call the database-backed APIs and handle responses
 */

import type { ListingApprovalStatus, PartnerVerificationStatus } from '@/lib/types';

export async function callReviewListing(
  listingId: string,
  status: ListingApprovalStatus,
  reason: string,
  adminUserId: string,
  verifiedPropertyBadge?: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/admin/listings/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listingId,
        status,
        reason,
        verifiedPropertyBadge,
        adminUserId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to review listing' };
    }

    return { success: true };
  } catch (err) {
    console.error('Review listing error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function callReviewPartner(
  partnerUid: string,
  status: PartnerVerificationStatus,
  reason: string,
  adminUserId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/admin/partners/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        partnerUid,
        status,
        reason,
        adminUserId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to review partner' };
    }

    return { success: true };
  } catch (err) {
    console.error('Review partner error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function callAddStaff(
  displayName: string,
  email: string,
  role: 'operational_admin',
  adminUserId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/admin/staff/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName,
        email,
        role,
        adminUserId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to add staff' };
    }

    return { success: true };
  } catch (err) {
    console.error('Add staff error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function callUpdateStaffStatus(
  staffUid: string,
  status: 'active' | 'suspended' | 'deactivated',
  reason: string,
  adminUserId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/admin/staff/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        staffUid,
        status,
        reason,
        adminUserId,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return { success: false, error: error.error || 'Failed to update staff status' };
    }

    return { success: true };
  } catch (err) {
    console.error('Update staff status error:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function loadAllMarketplaceData() {
  try {
    const response = await fetch('/api/data/load');
    if (!response.ok) {
      throw new Error('Failed to load marketplace data');
    }
    return await response.json();
  } catch (error) {
    console.error('Load data error:', error);
    throw error;
  }
}
