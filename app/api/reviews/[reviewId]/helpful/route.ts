import { NextRequest, NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ reviewId: string }>;
}

// POST /api/reviews/[reviewId]/helpful - Mark review as helpful/not helpful
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { reviewId } = await context.params;
    const { is_helpful } = await request.json();

    if (typeof is_helpful !== 'boolean') {
      return NextResponse.json(
        { error: 'is_helpful must be a boolean' },
        { status: 400 }
      );
    }

    // For now, return success without storing
    // TODO: Implement proper helpful vote storage after migration
    return NextResponse.json({ message: 'Vote recorded successfully' }, { status: 201 });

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
  context: RouteContext
) {
  try {
    // For now, return success without storing
    // TODO: Implement proper helpful vote removal after migration
    return NextResponse.json({ message: 'Vote removed successfully' });

  } catch (error: any) {
    console.error('Error removing helpful vote:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove vote' },
      { status: 500 }
    );
  }
}
