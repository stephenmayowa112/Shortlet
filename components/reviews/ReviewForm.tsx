'use client';

import { useState } from 'react';
import { Star, Upload, X, Loader2 } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

interface ReviewFormProps {
  bookingId: string;
  listingId: string;
  listingCategory: 'apartments' | 'cars' | 'boats';
  listingTitle: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ReviewForm({
  bookingId,
  listingId,
  listingCategory,
  listingTitle,
  onSuccess,
  onCancel
}: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [images, setImages] = useState<Array<{ file: File; preview: string; caption: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Create Supabase client for storage uploads
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  );
  const [error, setError] = useState('');

  const supabase = createClientComponentClient();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 5) {
      setError('You can upload a maximum of 5 images');
      return;
    }

    const newImages = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      caption: ''
    }));

    setImages(prev => [...prev, ...newImages]);
    setError('');
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const updateImageCaption = (index: number, caption: string) => {
    setImages(prev => {
      const newImages = [...prev];
      newImages[index].caption = caption;
      return newImages;
    });
  };

  const uploadImages = async (): Promise<Array<{ image_url: string; caption: string }>> => {
    if (images.length === 0) return [];

    setUploading(true);
    const uploadedImages: Array<{ image_url: string; caption: string }> = [];

    try {
      for (const img of images) {
        const fileExt = img.file.name.split('.').pop();
        const fileName = `${bookingId}-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `review-images/${fileName}`;

        const { data, error } = await supabase.storage
          .from('listings')
          .upload(filePath, img.file);

        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage
          .from('listings')
          .getPublicUrl(filePath);

        uploadedImages.push({
          image_url: publicUrl,
          caption: img.caption
        });
      }

      return uploadedImages;
    } catch (error) {
      console.error('Error uploading images:', error);
      throw new Error('Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    if (!comment.trim()) {
      setError('Please write a review');
      return;
    }

    setSubmitting(true);

    try {
      // Upload images first
      const uploadedImages = await uploadImages();

      // Submit review
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          booking_id: bookingId,
          listing_id: listingId,
          listing_category: listingCategory,
          rating,
          title,
          comment,
          images: uploadedImages
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit review');
      }

      // Clean up image previews
      images.forEach(img => URL.revokeObjectURL(img.preview));

      onSuccess?.();
    } catch (error: any) {
      setError(error.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            className="focus:outline-none transition-transform hover:scale-110"
          >
            <Star
              className={`w-8 h-8 ${
                star <= (hoverRating || rating)
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="glass-card-default p-6">
      <h3 className="text-2xl font-bold text-gray-900 mb-2">Write a Review</h3>
      <p className="text-gray-600 mb-6">{listingTitle}</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Rating */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-3">
            Rating *
          </label>
          {renderStars()}
          {rating > 0 && (
            <p className="text-sm text-gray-600 mt-2">
              {rating === 1 && 'Poor'}
              {rating === 2 && 'Fair'}
              {rating === 3 && 'Good'}
              {rating === 4 && 'Very Good'}
              {rating === 5 && 'Excellent'}
            </p>
          )}
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-semibold text-gray-900 mb-2">
            Title (Optional)
          </label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarize your experience"
            maxLength={100}
            className="w-full px-4 py-2 glass-card-default focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Comment */}
        <div>
          <label htmlFor="comment" className="block text-sm font-semibold text-gray-900 mb-2">
            Your Review *
          </label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share details about your experience..."
            rows={6}
            maxLength={1000}
            required
            className="w-full px-4 py-3 glass-card-default focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <p className="text-sm text-gray-500 mt-1">{comment.length}/1000 characters</p>
        </div>

        {/* Images */}
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-2">
            Photos (Optional)
          </label>
          <p className="text-sm text-gray-600 mb-3">Add up to 5 photos to your review</p>

          {images.length < 5 && (
            <label className="flex items-center justify-center gap-2 px-4 py-3 glass-card-default hover:scale-105 transition-transform cursor-pointer">
              <Upload className="w-5 h-5" />
              <span>Upload Photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          )}

          {images.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {images.map((img, index) => (
                <div key={index} className="relative glass-card-default p-2">
                  <img
                    src={img.preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg mb-2"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-3 right-3 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={img.caption}
                    onChange={(e) => updateImageCaption(index, e.target.value)}
                    placeholder="Add caption (optional)"
                    maxLength={100}
                    className="w-full px-2 py-1 text-sm bg-white bg-opacity-50 rounded border border-gray-300 focus:outline-none focus:border-blue-500"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Submit Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={submitting || uploading}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {(submitting || uploading) && <Loader2 className="w-5 h-5 animate-spin" />}
            {uploading ? 'Uploading Images...' : submitting ? 'Submitting...' : 'Submit Review'}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting || uploading}
              className="px-6 py-3 glass-card-default hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          )}
        </div>

        <p className="text-xs text-gray-500 text-center">
          Your review will be visible after admin approval
        </p>
      </form>
    </div>
  );
}
