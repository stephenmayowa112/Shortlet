import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

// GET /api/admin/reviews - Fetch all reviews for moderation
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') || 'pending'; // pending, approved, rejected
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // For now, return empty reviews until database migration is run
    // TODO: Implement proper review fetching from Supabase after migration
    const reviews: any[] = [];

    return NextResponse.json({
      reviews,
      pagination: {
        total: 0,
        limit,
        offset,
        hasMore: false
      }
    });

  } catch (error: any) {
    console.error('Error fetching reviews for moderation:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/reviews - Moderate a review (approve/reject)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { reviewId, action, rejectionReason } = body;

    // Validation
    if (!reviewId || !action) {
      return NextResponse.json(
        { error: 'reviewId and action are required' },
        { status: 400 }
      );
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'action must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    if (action === 'reject' && !rejectionReason) {
      return NextResponse.json(
        { error: 'rejectionReason is required when rejecting' },
        { status: 400 }
      );
    }

    // For now, return success without storing
    // TODO: Implement proper review moderation after migration
    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    return NextResponse.json({
      message: `Review ${action}d successfully`,
      review: {
        reviewId,
        moderationStatus: newStatus,
        moderationReason: rejectionReason || null,
        moderatedAt: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error moderating review:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to moderate review' },
      { status: 500 }
    );
  }
}
