'use client';

import { useSearchParams } from 'next/navigation';
import ReviewList from '@/components/reviews/ReviewList';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

function ReviewsContent() {
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listing_id');
  const category = searchParams.get('category') as 'apartment' | 'car' | 'boat' | null;
  const listingTitle = searchParams.get('title');

  if (!listingId || !category) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="glass-card-default p-8 text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Invalid Request</h1>
          <p className="text-gray-600 mb-6">Missing listing information to display reviews.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:scale-105 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold mb-4 hover:scale-105 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Listings
          </Link>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Reviews</h1>
          {listingTitle && (
            <p className="text-xl text-gray-600">{decodeURIComponent(listingTitle)}</p>
          )}
        </div>

        {/* Reviews */}
        <ReviewList listingId={listingId} category={category} />
      </div>
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
          <p role="status" className="text-gray-600">Loading reviews...</p>
        </div>
      }
    >
      <ReviewsContent />
    </Suspense>
  );
}
