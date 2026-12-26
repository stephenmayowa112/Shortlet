'use client';

import { useState, useEffect } from 'react';
import { Review, ReviewImage, PartnerResponse } from '@/lib/types';
import { Star, MessageSquare, Send, Edit2, Trash2, Loader2, Calendar, User } from 'lucide-react';
import { GlassCard } from '@/components/ui/GlassCard';

interface ReviewWithDetails extends Review {
  images?: ReviewImage[];
  partnerResponse?: PartnerResponse;
}

interface PartnerReviewsProps {
  partnerUid: string;
}

export default function PartnerReviews({ partnerUid }: PartnerReviewsProps) {
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondingToId, setRespondingToId] = useState<string | null>(null);
  const [editingResponseId, setEditingResponseId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, [partnerUid]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      // For now, return empty until database migration
      // TODO: Fetch partner's listing reviews after migration
      setReviews([]);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitResponse = async (reviewId: string) => {
    if (!responseText.trim()) {
      alert('Please enter a response');
      return;
    }

    if (responseText.length > 500) {
      alert('Response must be 500 characters or less');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/reviews/${reviewId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          responseText: responseText.trim(),
          partnerUid
        })
      });

      if (response.ok) {
        // Refresh reviews
        await fetchReviews();
        setRespondingToId(null);
        setResponseText('');
        alert('Response submitted successfully!');
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to submit response');
      }
    } catch (error) {
      console.error('Error submitting response:', error);
      alert('Failed to submit response');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateResponse = async (reviewId: string) => {
    if (!responseText.trim()) {
      alert('Please enter a response');
      return;
    }

    if (responseText.length > 500) {
      alert('Response must be 500 characters or less');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/reviews/${reviewId}/respond`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responseText: responseText.trim() })
      });

      if (response.ok) {
        // Refresh reviews
        await fetchReviews();
        setEditingResponseId(null);
        setResponseText('');
        alert('Response updated successfully!');
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update response');
      }
    } catch (error) {
      console.error('Error updating response:', error);
      alert('Failed to update response');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteResponse = async (reviewId: string) => {
    if (!confirm('Are you sure you want to delete your response?')) {
      return;
    }

    try {
      const response = await fetch(`/api/reviews/${reviewId}/respond`, {
        method: 'DELETE'
      });

      if (response.ok) {
        // Refresh reviews
        await fetchReviews();
        alert('Response deleted successfully!');
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete response');
      }
    } catch (error) {
      console.error('Error deleting response:', error);
      alert('Failed to delete response');
    }
  };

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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600" />
        <p className="text-gray-600 mt-4">Loading reviews...</p>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <GlassCard variant="widget" className="p-12 text-center">
        <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Reviews Yet</h3>
        <p className="text-gray-600">
          Reviews from your guests will appear here once they're approved.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Your Reviews</h2>
        <p className="text-sm text-gray-600 mt-1">
          Respond to customer reviews to build trust and improve your reputation
        </p>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => (
          <GlassCard key={review.reviewId} variant="default" className="p-6">
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                      {review.customerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{review.customerName}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        {formatDate(review.createdAt)}
                      </div>
                    </div>
                  </div>
                  {renderStars(review.rating)}
                </div>

                <div className="text-right text-sm">
                  <p className="text-gray-600">Booking: {review.bookingRef}</p>
                  <p className="text-gray-600 capitalize">{review.listingCategory}</p>
                </div>
              </div>

              {/* Comment */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-800 leading-relaxed">{review.comment}</p>
              </div>

              {/* Images */}
              {review.images && review.images.length > 0 && (
                <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                  {review.images.map((img) => (
                    <img
                      key={img.imageId}
                      src={img.imageUrl}
                      alt="Review image"
                      className="w-full h-24 object-cover rounded-lg"
                    />
                  ))}
                </div>
              )}

              {/* Partner Response */}
              {review.partnerResponse ? (
                <div className="ml-6 pl-6 border-l-2 border-blue-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <MessageSquare className="w-4 h-4 text-blue-600" />
                      <span className="font-semibold text-blue-900">Your Response</span>
                      <span className="text-gray-500">• {formatDate(review.partnerResponse.createdAt)}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setEditingResponseId(review.reviewId);
                          setResponseText(review.partnerResponse!.responseText);
                        }}
                        className="p-1.5 text-gray-600 hover:text-blue-600 transition-colors"
                        title="Edit response"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteResponse(review.reviewId)}
                        className="p-1.5 text-gray-600 hover:text-red-600 transition-colors"
                        title="Delete response"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {editingResponseId === review.reviewId ? (
                    <div className="space-y-3">
                      <textarea
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        maxLength={500}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500">{responseText.length}/500 characters</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingResponseId(null);
                              setResponseText('');
                            }}
                            disabled={submitting}
                            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleUpdateResponse(review.reviewId)}
                            disabled={submitting || !responseText.trim()}
                            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            {submitting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Send className="w-4 h-4" />
                                Update
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-700 leading-relaxed">{review.partnerResponse.responseText}</p>
                  )}
                </div>
              ) : (
                <div className="pt-4 border-t border-gray-200">
                  {respondingToId === review.reviewId ? (
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-gray-900">
                        Your Response
                      </label>
                      <textarea
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        placeholder="Thank your customer and address any concerns..."
                        maxLength={500}
                        rows={3}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        autoFocus
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500">{responseText.length}/500 characters</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setRespondingToId(null);
                              setResponseText('');
                            }}
                            disabled={submitting}
                            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSubmitResponse(review.reviewId)}
                            disabled={submitting || !responseText.trim()}
                            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            {submitting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <Send className="w-4 h-4" />
                                Submit Response
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setRespondingToId(review.reviewId)}
                      className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Respond to Review
                    </button>
                  )}
                </div>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
