import { NextRequest, NextResponse } from 'next/server';
import { getRepositories } from '@/lib/repositories';

interface RouteContext {
  params: Promise<{ reviewId: string }>;
}

// POST /api/reviews/[reviewId]/respond - Partner responds to a review
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { reviewId } = await context.params;
    const { responseText, partnerUid } = await request.json();

    // Validation
    if (!responseText || !responseText.trim()) {
      return NextResponse.json(
        { error: 'responseText is required' },
        { status: 400 }
      );
    }

    if (responseText.length > 500) {
      return NextResponse.json(
        { error: 'Response must be 500 characters or less' },
        { status: 400 }
      );
    }

    if (!partnerUid) {
      return NextResponse.json(
        { error: 'partnerUid is required' },
        { status: 400 }
      );
    }

    // For now, return success without storing
    // TODO: Implement proper partner response storage after migration
    const response = {
      responseId: `resp_${Date.now()}`,
      reviewId,
      partnerUid,
      responseText: responseText.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return NextResponse.json({
      message: 'Response submitted successfully',
      response
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error submitting partner response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit response' },
      { status: 500 }
    );
  }
}

// GET /api/reviews/[reviewId]/respond - Get partner response for a review
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { reviewId } = await context.params;

    // For now, return null until database migration is run
    // TODO: Implement proper partner response fetching after migration
    return NextResponse.json({ response: null });

  } catch (error: any) {
    console.error('Error fetching partner response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch response' },
      { status: 500 }
    );
  }
}

// PATCH /api/reviews/[reviewId]/respond - Update partner response
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { reviewId } = await context.params;
    const { responseText } = await request.json();

    // Validation
    if (!responseText || !responseText.trim()) {
      return NextResponse.json(
        { error: 'responseText is required' },
        { status: 400 }
      );
    }

    if (responseText.length > 500) {
      return NextResponse.json(
        { error: 'Response must be 500 characters or less' },
        { status: 400 }
      );
    }

    // For now, return success without storing
    // TODO: Implement proper partner response update after migration
    return NextResponse.json({
      message: 'Response updated successfully'
    });

  } catch (error: any) {
    console.error('Error updating partner response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update response' },
      { status: 500 }
    );
  }
}

// DELETE /api/reviews/[reviewId]/respond - Delete partner response
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { reviewId } = await context.params;

    // For now, return success without storing
    // TODO: Implement proper partner response deletion after migration
    return NextResponse.json({
      message: 'Response deleted successfully'
    });

  } catch (error: any) {
    console.error('Error deleting partner response:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete response' },
      { status: 500 }
    );
  }
}
