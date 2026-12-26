'use client';

import { useState } from 'react';
import { Review, PartnerResponse, ReviewImage } from '@/lib/types';
import { Star, ThumbsUp, ThumbsDown, MessageSquare, Calendar } from 'lucide-react';
interface ReviewCardProps {
  review: Review;
  partnerResponse?: PartnerResponse;
  images?: Array<ReviewImage>;
  helpfulVotes?: Array<{ id: string; user_id: string; is_helpful: boolean }>;
  currentUserId?: string | null;
  onHelpfulVote?: (reviewId: string, isHelpful: boolean) => void;
}

export default function ReviewCard({
  review,
  partnerResponse,
  images,
  helpfulVotes,
  currentUserId,
  onHelpfulVote
}: ReviewCardProps) {
  const [userVote, setUserVote] = useState<boolean | null>(() => {
    if (!currentUserId || !helpfulVotes) return null;
    const vote = helpfulVotes.find(v => v.user_id === currentUserId);
    return vote ? vote.is_helpful : null;
  });
  const [helpfulCount, setHelpfulCount] = useState(
    helpfulVotes?.filter(v => v.is_helpful).length || 0
  );
  const [isVoting, setIsVoting] = useState(false);

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const handleVote = async (isHelpful: boolean) => {
    if (!currentUserId || isVoting) return;

    setIsVoting(true);
    try {
      // If clicking same vote, remove it
      if (userVote === isHelpful) {
        const response = await fetch(`/api/reviews/${review.reviewId}/helpful`, {
          method: 'DELETE'
        });

        if (response.ok) {
          setUserVote(null);
          if (isHelpful) {
            setHelpfulCount(prev => Math.max(0, prev - 1));
          }
          onHelpfulVote?.(review.reviewId, isHelpful);
        }
      } else {
        // Add or update vote
        const response = await fetch(`/api/reviews/${review.reviewId}/helpful`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_helpful: isHelpful })
        });

        if (response.ok) {
          // Adjust helpful count
          if (userVote === true && !isHelpful) {
            // Was helpful, now not helpful
            setHelpfulCount(prev => Math.max(0, prev - 1));
          } else if (userVote === false && isHelpful) {
            // Was not helpful, now helpful
            setHelpfulCount(prev => prev + 1);
          } else if (userVote === null && isHelpful) {
            // New helpful vote
            setHelpfulCount(prev => prev + 1);
          }
          
          setUserVote(isHelpful);
          onHelpfulVote?.(review.reviewId, isHelpful);
        }
      }
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setIsVoting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const reviewerName = review.customerName || 'Anonymous';

  return (
    <div className="glass-card-default p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
              {reviewerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{reviewerName}</p>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Calendar className="w-3 h-3" />
                {formatDate(review.createdAt)}
              </div>
            </div>
          </div>
          {renderStars(review.rating)}
        </div>
      </div>

      {/* Comment */}
      {review.comment && (
        <p className="text-gray-700 leading-relaxed">{review.comment}</p>
      )}

      {/* Images */}
      {images && images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {images.map((img) => (
            <div key={img.imageId} className="relative group">
              <img
                src={img.imageUrl}
                alt="Review image"
                className="w-full h-32 object-cover rounded-lg"
              />
            </div>
          ))}
        </div>
      )}

      {/* Helpful votes */}
      <div className="flex items-center gap-4 pt-3 border-t border-gray-200">
        <span className="text-sm text-gray-600">Was this helpful?</span>
        <div className="flex gap-2">
          <button
            onClick={() => handleVote(true)}
            disabled={!currentUserId || isVoting}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${
              userVote === true
                ? 'bg-green-100 text-green-700 border-2 border-green-500'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border-2 border-transparent'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <ThumbsUp className="w-4 h-4" />
            {helpfulCount > 0 && <span>{helpfulCount}</span>}
          </button>
          <button
            onClick={() => handleVote(false)}
            disabled={!currentUserId || isVoting}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors ${
              userVote === false
                ? 'bg-red-100 text-red-700 border-2 border-red-500'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border-2 border-transparent'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Partner Response */}
      {partnerResponse && (
        <div className="ml-6 pl-6 border-l-2 border-blue-200 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <span className="font-semibold text-blue-900">Response from Host</span>
            <span className="text-gray-500">• {formatDate(partnerResponse.createdAt)}</span>
          </div>
          <p className="text-gray-700 leading-relaxed">{partnerResponse.responseText}</p>
        </div>
      )}
    </div>
  );
}
