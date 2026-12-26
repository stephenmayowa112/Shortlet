import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ReviewListingRequest {
  listingId: string;
  status: 'approved' | 'rejected' | 'changes_requested';
  reason: string;
  verifiedPropertyBadge?: boolean;
  adminUserId: string;
}

/**
 * POST /api/admin/listings/review
 * Approve, reject, or request changes for a listing
 * Requires Super Admin
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as ReviewListingRequest;
    const { listingId, status, reason, verifiedPropertyBadge, adminUserId } = body;

    if (!listingId || !status || !reason || !adminUserId) {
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

    // Get the listing
    const listing = await repos.listings.getPrivateListingById(listingId);
    if (!listing) {
      return NextResponse.json(
        { error: 'Listing not found' },
        { status: 404 }
      );
    }

    // Update listing - save with new status and badge
    const updatedListing = {
      ...listing,
      status,
      verifiedPropertyBadge: typeof verifiedPropertyBadge === 'boolean' 
        ? verifiedPropertyBadge 
        : listing.verifiedPropertyBadge,
      updatedAt: new Date().toISOString(),
    };
    
    await repos.listings.savePrivateListing(updatedListing);

    // If approved, also publish to public listings
    if (status === 'approved') {
      const publicListing: any = {
        listingId: listing.listingId,
        category: listing.category,
        status: 'approved',
        title: listing.title,
        summary: listing.summary,
        city: listing.city,
        area: listing.area,
        safeStreetLabel: listing.safeStreetLabel,
        rateKobo: listing.rateKobo,
        rentalBasis: listing.rentalBasis,
        cautionFeeKobo: listing.cautionFeeKobo,
        currency: listing.currency,
        originatorDisplayName: listing.originatorDisplayName,
        verifiedPropertyBadge: updatedListing.verifiedPropertyBadge,
        specs: listing.specs,
        rules: listing.rules,
        featureIds: listing.featureIds,
        watermarkedPhotos: listing.watermarkedPhotos,
        watermarkedVideoUrl: listing.watermarkedVideoUrl,
        originatorPartnerUid: listing.originatorUid,
        averageRating: listing.averageRating || 0,
        reviewCount: listing.reviewCount || 0,
        createdAt: listing.createdAt,
        updatedAt: updatedListing.updatedAt,
      };
      await repos.listings.publishApprovedListing(publicListing);
    }

    // Log audit entry
    await repos.audit.append({
      actorUid: adminUserId,
      actorRole: 'super_admin',
      action: `LISTING_${status.toUpperCase()}`,
      targetId: listingId,
      targetType: 'listing',
      timestamp: new Date().toISOString(),
      metadata: { reason, verifiedPropertyBadge },
    });

    return NextResponse.json({
      success: true,
      message: `Listing ${status}`,
      listingId,
    });
  } catch (error) {
    console.error('Listing review error:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
