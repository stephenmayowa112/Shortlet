import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

// GET /api/reviews - Fetch reviews for a listing
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const listingId = searchParams.get('listing_id');
    const category = searchParams.get('category');
    const rating = searchParams.get('rating');
    const sortBy = searchParams.get('sort') || 'recent';
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!listingId || !category) {
      return NextResponse.json(
        { error: 'listing_id and category are required' },
        { status: 400 }
      );
    }

    // For now, return empty reviews until database migration is run
    // TODO: Implement proper review fetching after migration
    const reviews: any[] = [];
    const summary = {
      total: 0,
      average: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };

    return NextResponse.json({
      reviews,
      summary,
      pagination: {
        total: 0,
        limit,
        offset,
        hasMore: false
      }
    });

  } catch (error: any) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Submit a new review
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      booking_id,
      listing_id,
      listing_category,
      rating,
      title,
      comment,
      images
    } = body;

    // Validation
    if (!booking_id || !listing_id || !listing_category || !rating) {
      return NextResponse.json(
        { error: 'booking_id, listing_id, listing_category, and rating are required' },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // For now, return success without storing
    // TODO: Implement proper review storage after migration
    return NextResponse.json({
      message: 'Review submitted successfully. It will be visible after admin approval.',
      review: {
        id: `review_${Date.now()}`,
        booking_id,
        listing_id,
        listing_category,
        rating,
        title,
        comment,
        status: 'pending'
      }
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error submitting review:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit review' },
      { status: 500 }
    );
  }
}
