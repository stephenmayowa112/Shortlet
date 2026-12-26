"use client";

import { useState, useEffect, useCallback } from 'react';
import type {
  PublicListing,
  PrivateListingRecord,
  PartnerProfile,
  BookingRecord,
  FeatureCatalogueItem,
  SystemConfig,
  AuditLogEntry,
  LedgerEntry,
  EnquiryTicket,
  SupportIssue,
  LiveInspection,
  ApartmentReview,
  StaffAccount,
} from '@/lib/types';

interface MarketplaceData {
  publicListings: PublicListing[];
  privateListings: PrivateListingRecord[];
  partners: PartnerProfile[];
  bookings: BookingRecord[];
  featureCatalogue: FeatureCatalogueItem[];
  config: SystemConfig;
  auditLogs: AuditLogEntry[];
  ledgerEntries: LedgerEntry[];
  tickets: EnquiryTicket[];
  supportIssues: SupportIssue[];
  inspections: LiveInspection[];
  reviews: ApartmentReview[];
  users: StaffAccount[];
}

/**
 * Hook to load and manage marketplace data from database
 * Implements Option C: Load from DB, keep local state, call APIs for mutations
 */
export function useMarketplaceData() {
  const [data, setData] = useState<MarketplaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load initial data from database
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/data/load');
      if (!response.ok) {
        throw new Error('Failed to load marketplace data');
      }

      const result = await response.json();
      
      setData({
        publicListings: result.publicListings || [],
        privateListings: result.privateListings || [],
        partners: result.partners || [],
        bookings: result.bookings || [],
        featureCatalogue: result.featureCatalogue || [],
        config: result.config || null,
        auditLogs: result.auditLogs || [],
        ledgerEntries: result.ledgerEntries || [],
        tickets: result.tickets || [],
        supportIssues: result.supportIssues || [],
        inspections: result.inspections || [],
        reviews: result.reviews || [],
        users: result.users || [],
      });
    } catch (err) {
      console.error('Failed to load marketplace data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Mutation: Review listing
  const reviewListing = useCallback(async (
    listingId: string,
    status: 'approved' | 'rejected' | 'changes_requested',
    reason: string,
    adminUserId: string,
    verifiedPropertyBadge?: boolean
  ) => {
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
        throw new Error(error.error || 'Failed to review listing');
      }

      // Refresh data after mutation
      await loadData();
      return { success: true };
    } catch (err) {
      console.error('Review listing error:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [loadData]);

  // Mutation: Review partner
  const reviewPartner = useCallback(async (
    partnerUid: string,
    status: 'approved' | 'rejected' | 'suspended' | 'more_info_requested',
    reason: string,
    adminUserId: string
  ) => {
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
        throw new Error(error.error || 'Failed to review partner');
      }

      // Refresh data after mutation
      await loadData();
      return { success: true };
    } catch (err) {
      console.error('Review partner error:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [loadData]);

  // Mutation: Add staff
  const addStaff = useCallback(async (
    displayName: string,
    email: string,
    role: 'operational_admin',
    adminUserId: string
  ) => {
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
        throw new Error(error.error || 'Failed to add staff');
      }

      // Refresh data after mutation
      await loadData();
      return { success: true };
    } catch (err) {
      console.error('Add staff error:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [loadData]);

  // Mutation: Update staff status
  const updateStaffStatus = useCallback(async (
    staffUid: string,
    status: 'active' | 'suspended' | 'deactivated',
    reason: string,
    adminUserId: string
  ) => {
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
        throw new Error(error.error || 'Failed to update staff status');
      }

      // Refresh data after mutation
      await loadData();
      return { success: true };
    } catch (err) {
      console.error('Update staff status error:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [loadData]);

  return {
    data,
    loading,
    error,
    loadData,
    // Mutations
    reviewListing,
    reviewPartner,
    addStaff,
    updateStaffStatus,
  };
}
