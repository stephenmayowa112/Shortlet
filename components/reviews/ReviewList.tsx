'use client';

import { useState, useEffect } from 'react';
import { Review } from '@/lib/types';
import ReviewCard from './ReviewCard';
import { Star, Filter, ChevronDown } from 'lucide-react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface ReviewListProps {
  listingId: string;
  category: 'apartments' | 'cars' | 'boats';
}

interface ReviewSummary {
  total: number;
  average: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

interface ReviewWithDetails extends Review {
  reviewer?: { uid: string; email: string; full_name?: string };
  partner_response?: {
    id: string;
    response_text: string;
    responded_at: string;
    responder?: { uid: string; email: string; full_name?: string };
  };
  images?: Array<{ id: string; image_url: string; caption?: string; display_order: number }>;
  helpful_votes?: Array<{ id: string; user_id: string; is_helpful: boolean }>;
}

export default function ReviewList({ listingId, category }: ReviewListProps) {
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'lowest' | 'helpful'>('recent');
  const [filterRating, setFilterRating] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const limit = 10;

  const supabase = createClientComponentClient();

  useEffect(() => {
    // Get current user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id || null);
    });
  }, []);

  useEffect(() => {
    fetchReviews(true);
  }, [listingId, category, sortBy, filterRating]);

  const fetchReviews = async (reset = false) => {
    setLoading(true);
    try {
      const currentOffset = reset ? 0 : offset;
      const params = new URLSearchParams({
        listing_id: listingId,
        category,
        sort: sortBy,
        limit: limit.toString(),
        offset: currentOffset.toString()
      });

      if (filterRating) {
        params.append('rating', filterRating.toString());
      }

      const response = await fetch(`/api/reviews?${params}`);
      const data = await response.json();

      if (response.ok) {
        if (reset) {
          setReviews(data.reviews);
          setOffset(limit);
        } else {
          setReviews(prev => [...prev, ...data.reviews]);
          setOffset(prev => prev + limit);
        }
        setSummary(data.summary);
        setHasMore(data.pagination.hasMore);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchReviews(false);
    }
  };

  const renderStars = (rating: number, size: 'sm' | 'md' = 'md') => {
    const starSize = size === 'sm' ? 'w-3 h-3' : 'w-5 h-5';
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const renderRatingBar = (rating: number, count: number) => {
    const percentage = summary ? (count / summary.total) * 100 : 0;
    return (
      <button
        onClick={() => setFilterRating(filterRating === rating ? null : rating)}
        className={`flex items-center gap-3 w-full py-2 px-3 rounded-lg transition-colors ${
          filterRating === rating ? 'bg-blue-50 border-2 border-blue-500' : 'hover:bg-gray-50'
        }`}
      >
        <span className="text-sm font-medium w-8">{rating} ★</span>
        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-yellow-400 transition-all"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="text-sm text-gray-600 w-12 text-right">{count}</span>
      </button>
    );
  };

  if (loading && reviews.length === 0) {
    return (
      <div className="glass-card-default p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!summary || summary.total === 0) {
    return (
      <div className="glass-card-default p-8 text-center">
        <Star className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Reviews Yet</h3>
        <p className="text-gray-600">Be the first to review this listing!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <div className="glass-card-gold p-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Average Rating */}
          <div className="flex flex-col items-center justify-center md:border-r md:pr-6">
            <div className="text-5xl font-bold text-gray-900 mb-2">
              {summary.average.toFixed(1)}
            </div>
            {renderStars(Math.round(summary.average), 'md')}
            <p className="text-sm text-gray-600 mt-2">{summary.total} reviews</p>
          </div>

          {/* Rating Distribution */}
          <div className="flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((rating) => 
              renderRatingBar(rating, summary.distribution[rating as keyof typeof summary.distribution])
            )}
          </div>
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-4 py-2 glass-card-default hover:scale-105 transition-transform"
        >
          <Filter className="w-4 h-4" />
          Filters
          <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-4 py-2 glass-card-default cursor-pointer"
        >
          <option value="recent">Most Recent</option>
          <option value="highest">Highest Rated</option>
          <option value="lowest">Lowest Rated</option>
          <option value="helpful">Most Helpful</option>
        </select>

        {filterRating && (
          <div className="px-4 py-2 glass-card-default flex items-center gap-2">
            <span className="text-sm">Showing {filterRating} star reviews</span>
            <button
              onClick={() => setFilterRating(null)}
              className="text-red-500 hover:text-red-700 font-semibold"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.map((review) => (
          <ReviewCard
            key={review.id}
            review={review}
            partnerResponse={review.partner_response}
            images={review.images}
            helpfulVotes={review.helpful_votes}
            currentUserId={currentUserId}
          />
        ))}
      </div>

      {/* Load More */}
      {hasMore && (
        <div className="text-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="px-6 py-3 glass-card-3d hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Loading...' : 'Load More Reviews'}
          </button>
        </div>
      )}
    </div>
  );
}
