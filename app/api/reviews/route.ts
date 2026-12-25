import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/reviews - Fetch reviews for a listing
export async function GET(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    const searchParams = request.nextUrl.searchParams;

    const listingId = searchParams.get('listing_id');
    const category = searchParams.get('category');
    const rating = searchParams.get('rating');
    const sortBy = searchParams.get('sort') || 'recent'; // recent, highest, lowest, helpful
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!listingId || !category) {
      return NextResponse.json(
        { error: 'listing_id and category are required' },
        { status: 400 }
      );
    }

    // Build query
    let query = supabase
      .from('reviews')
      .select(`
        *,
        reviewer:users!reviews_reviewer_id_fkey(uid, email, full_name),
        partner_response:partner_responses(
          id,
          response_text,
          responded_at,
          responder:users!partner_responses_responder_id_fkey(uid, email, full_name)
        ),
        images:review_images(id, image_url, caption, display_order),
        helpful_votes:review_helpful_votes(id, user_id, is_helpful)
      `)
      .eq('listing_id', listingId)
      .eq('listing_category', category)
      .eq('status', 'approved');

    // Filter by rating if specified
    if (rating) {
      query = query.eq('rating', parseInt(rating));
    }

    // Sort
    switch (sortBy) {
      case 'highest':
        query = query.order('rating', { ascending: false });
        break;
      case 'lowest':
        query = query.order('rating', { ascending: true });
        break;
      case 'helpful':
        query = query.order('helpful_count', { ascending: false });
        break;
      case 'recent':
      default:
        query = query.order('created_at', { ascending: false });
    }

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data: reviews, error } = await query;

    if (error) throw error;

    // Get total count for pagination
    const { count } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('listing_id', listingId)
      .eq('listing_category', category)
      .eq('status', 'approved');

    // Get rating summary
    const { data: ratingSummary } = await supabase
      .from('reviews')
      .select('rating')
      .eq('listing_id', listingId)
      .eq('listing_category', category)
      .eq('status', 'approved');

    const summary = {
      total: count || 0,
      average: ratingSummary && ratingSummary.length > 0
        ? ratingSummary.reduce((acc, r) => acc + r.rating, 0) / ratingSummary.length
        : 0,
      distribution: {
        5: ratingSummary?.filter(r => r.rating === 5).length || 0,
        4: ratingSummary?.filter(r => r.rating === 4).length || 0,
        3: ratingSummary?.filter(r => r.rating === 3).length || 0,
        2: ratingSummary?.filter(r => r.rating === 2).length || 0,
        1: ratingSummary?.filter(r => r.rating === 1).length || 0,
      }
    };

    return NextResponse.json({
      reviews,
      summary,
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (offset + limit) < (count || 0)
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
    const supabase = createRouteHandlerClient({ cookies });
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      booking_id,
      listing_id,
      listing_category,
      rating,
      title,
      comment,
      images // array of { image_url, caption }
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

    // Check if booking exists and belongs to user
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, customer_id, status')
      .eq('id', booking_id)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    if (booking.customer_id !== user.id) {
      return NextResponse.json(
        { error: 'You can only review your own bookings' },
        { status: 403 }
      );
    }

    // Check if user already reviewed this booking
    const { data: existingReview } = await supabase
      .from('reviews')
      .select('id')
      .eq('booking_id', booking_id)
      .single();

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this booking' },
        { status: 400 }
      );
    }

    // Insert review
    const { data: review, error: reviewError } = await supabase
      .from('reviews')
      .insert({
        booking_id,
        listing_id,
        listing_category,
        reviewer_id: user.id,
        rating,
        title,
        comment,
        status: 'pending' // Reviews need approval
      })
      .select()
      .single();

    if (reviewError) throw reviewError;

    // Insert images if provided
    if (images && images.length > 0) {
      const imageInserts = images.map((img: any, index: number) => ({
        review_id: review.id,
        image_url: img.image_url,
        caption: img.caption || null,
        display_order: index
      }));

      const { error: imagesError } = await supabase
        .from('review_images')
        .insert(imageInserts);

      if (imagesError) {
        console.error('Error inserting review images:', imagesError);
      }
    }

    return NextResponse.json({
      message: 'Review submitted successfully. It will be visible after admin approval.',
      review
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error submitting review:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit review' },
      { status: 500 }
    );
  }
}
