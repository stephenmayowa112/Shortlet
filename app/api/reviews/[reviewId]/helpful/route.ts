import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/reviews/[reviewId]/helpful - Mark review as helpful/not helpful
export async function POST(
  request: NextRequest,
  { params }: { params: { reviewId: string } }
) {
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

    const { reviewId } = params;
    const { is_helpful } = await request.json();

    if (typeof is_helpful !== 'boolean') {
      return NextResponse.json(
        { error: 'is_helpful must be a boolean' },
        { status: 400 }
      );
    }

    // Check if review exists
    const { data: review } = await supabase
      .from('reviews')
      .select('id')
      .eq('id', reviewId)
      .single();

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Check if user already voted
    const { data: existingVote } = await supabase
      .from('review_helpful_votes')
      .select('id, is_helpful')
      .eq('review_id', reviewId)
      .eq('user_id', user.id)
      .single();

    if (existingVote) {
      // Update existing vote if different
      if (existingVote.is_helpful !== is_helpful) {
        const { error } = await supabase
          .from('review_helpful_votes')
          .update({ is_helpful })
          .eq('id', existingVote.id);

        if (error) throw error;

        return NextResponse.json({ message: 'Vote updated successfully' });
      } else {
        return NextResponse.json({ message: 'Vote already recorded' });
      }
    } else {
      // Insert new vote
      const { error } = await supabase
        .from('review_helpful_votes')
        .insert({
          review_id: reviewId,
          user_id: user.id,
          is_helpful
        });

      if (error) throw error;

      return NextResponse.json({ message: 'Vote recorded successfully' }, { status: 201 });
    }

  } catch (error: any) {
    console.error('Error recording helpful vote:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to record vote' },
      { status: 500 }
    );
  }
}

// DELETE /api/reviews/[reviewId]/helpful - Remove helpful vote
export async function DELETE(
  request: NextRequest,
  { params }: { params: { reviewId: string } }
) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { reviewId } = params;

    const { error } = await supabase
      .from('review_helpful_votes')
      .delete()
      .eq('review_id', reviewId)
      .eq('user_id', user.id);

    if (error) throw error;

    return NextResponse.json({ message: 'Vote removed successfully' });

  } catch (error: any) {
    console.error('Error removing helpful vote:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove vote' },
      { status: 500 }
    );
  }
}
