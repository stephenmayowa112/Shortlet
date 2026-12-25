# Review System Implementation Guide

## Overview
Complete review system for Shortlet Connect supporting all listing categories (apartments, cars, boats) with ratings, comments, images, helpful votes, and partner responses.

## Database Setup

### Required Migration
Run the migration file in Supabase SQL Editor:
```
supabase/migrations/20250128_enhanced_review_system.sql
```

This creates:
- **reviews** table (upgraded from apartment_reviews)
- **partner_responses** table (hosts can respond to reviews)
- **review_helpful_votes** table (users can vote on helpful reviews)
- **review_images** table (up to 5 images per review)
- Indexes for performance
- Automatic triggers for helpful_count updates
- Row Level Security (RLS) policies

## API Endpoints

### GET /api/reviews
Fetch reviews for a listing with filtering and pagination.

**Query Parameters:**
- `listing_id` (required) - Listing UUID
- `category` (required) - 'apartments', 'cars', or 'boats'
- `rating` (optional) - Filter by specific rating (1-5)
- `sort` (optional) - 'recent', 'highest', 'lowest', 'helpful' (default: recent)
- `limit` (optional) - Results per page (default: 10)
- `offset` (optional) - Pagination offset (default: 0)

**Response:**
```json
{
  "reviews": [...],
  "summary": {
    "total": 25,
    "average": 4.3,
    "distribution": {
      "5": 12,
      "4": 8,
      "3": 3,
      "2": 1,
      "1": 1
    }
  },
  "pagination": {
    "total": 25,
    "limit": 10,
    "offset": 0,
    "hasMore": true
  }
}
```

### POST /api/reviews
Submit a new review (requires authentication).

**Request Body:**
```json
{
  "booking_id": "SC-BK-123",
  "listing_id": "uuid",
  "listing_category": "apartments",
  "rating": 5,
  "title": "Amazing stay!",
  "comment": "Had a wonderful experience...",
  "images": [
    {
      "image_url": "https://...",
      "caption": "Beautiful view"
    }
  ]
}
```

**Validation:**
- User must own the booking
- Cannot review same booking twice
- Rating must be 1-5
- Reviews start with status 'pending' (need admin approval)

### POST /api/reviews/[reviewId]/helpful
Vote on review helpfulness (requires authentication).

**Request Body:**
```json
{
  "is_helpful": true
}
```

- Clicking same vote removes it
- Can change vote from helpful to not helpful (or vice versa)
- Automatically updates `helpful_count` on reviews table

### DELETE /api/reviews/[reviewId]/helpful
Remove your helpful vote.

## UI Components

### ReviewCard
Displays individual review with:
- Reviewer name and avatar (first letter)
- Rating stars (5-star display)
- Review title and comment
- Review images with captions (hover to view)
- Helpful voting buttons with counts
- Partner response (if exists)
- Formatted dates

**Usage:**
```tsx
import ReviewCard from '@/components/reviews/ReviewCard';

<ReviewCard
  review={review}
  partnerResponse={review.partner_response}
  images={review.images}
  helpfulVotes={review.helpful_votes}
  currentUserId={currentUserId}
  onHelpfulVote={(reviewId, isHelpful) => {
    // Optional callback after vote
  }}
/>
```

### ReviewList
Complete review section with summary, filters, and pagination:
- Rating summary card (average, total, distribution bars)
- Filter by rating (click on distribution bars)
- Sort options (recent, highest, lowest, most helpful)
- Infinite scroll / load more pagination
- Empty state for no reviews
- Loading skeleton

**Usage:**
```tsx
import ReviewList from '@/components/reviews/ReviewList';

<ReviewList
  listingId="listing-uuid"
  category="apartments"
/>
```

### ReviewForm
Full review submission form with:
- 5-star rating selector with labels (Poor → Excellent)
- Optional title field
- Comment textarea (required, max 1000 chars)
- Image upload (up to 5 images, with captions)
- Image preview with remove button
- Upload progress indicator
- Form validation and error handling

**Usage:**
```tsx
import ReviewForm from '@/components/reviews/ReviewForm';

<ReviewForm
  bookingId="SC-BK-123"
  listingId="listing-uuid"
  listingCategory="apartments"
  listingTitle="Luxury 2BR Apartment"
  onSuccess={() => {
    // Callback after successful submission
  }}
  onCancel={() => {
    // Optional cancel callback
  }}
/>
```

## Integration Points

### 1. Listing Detail Modal
Reviews automatically display for all listing categories:
```tsx
// components/ListingDetailModal.tsx
import ReviewList from '@/components/reviews/ReviewList';

// Replaces old apartment-only review section
<div className="space-y-4 pt-4 border-t border-stone-200">
  <h3>Customer Reviews</h3>
  <ReviewList listingId={listing.listingId} category={listing.category} />
</div>
```

### 2. Customer Bookings Dashboard
Customers can review completed bookings:
```tsx
// components/CustomerBookingsView.tsx
import ReviewForm from '@/components/reviews/ReviewForm';

// Shows "Leave a Review" button for completed bookings
// Displays full ReviewForm when clicked
{eligibleForReview && (
  <ReviewForm
    bookingId={booking.id}
    listingId={booking.listing_id}
    listingCategory={booking.category}
    listingTitle={booking.title}
    onSuccess={() => { /* ... */ }}
  />
)}
```

### 3. Standalone Reviews Page
Direct link to view all reviews:
```
/reviews?listing_id=uuid&category=apartments&title=Listing+Title
```

## Image Upload

Reviews support up to 5 images stored in Supabase Storage:

**Storage Bucket:** `listings`
**Path:** `review-images/{booking_id}-{timestamp}-{random}.{ext}`

Images are uploaded to Supabase storage before review submission:
1. User selects images (max 5)
2. Add optional captions
3. On submit, images upload first
4. Public URLs saved to `review_images` table
5. Display in ReviewCard with hover captions

## Admin Moderation (Phase 2)

Reviews start with `status: 'pending'` and need admin approval:

**Next Steps:**
1. Add review moderation tab to Admin/Super Admin dashboard
2. Display pending reviews with full content
3. Approve/Reject buttons
4. Update status to 'approved' or 'rejected'
5. Optional: Add rejection reason field

**SQL for Admin Dashboard:**
```sql
SELECT * FROM reviews
WHERE status = 'pending'
ORDER BY created_at DESC;
```

## Partner Responses (Phase 3)

Hosts/partners can respond to reviews:

**Next Steps:**
1. Add "Respond" button to partner dashboard review list
2. Response form (text only, max 500 chars)
3. POST /api/reviews/[reviewId]/respond
4. Store in `partner_responses` table
5. Display in ReviewCard (already implemented)

**Table Structure:**
```sql
partner_responses (
  id,
  review_id FK,
  responder_id FK → users,
  response_text,
  responded_at
)
```

## Analytics & Stats (Phase 4)

**Potential Features:**
- Average rating per listing (already calculated)
- Review count per listing (already calculated)
- Most helpful reviewers
- Response rate for partners
- Average response time
- Rating trends over time
- Review velocity (reviews per month)

## Security & Validation

**Row Level Security (RLS):**
- Reviews: Anyone can read approved reviews
- Helpful votes: Authenticated users can vote
- Review images: Anyone can read
- Partner responses: Anyone can read approved reviews' responses

**Business Rules:**
1. ✅ Only completed bookings can be reviewed
2. ✅ One review per booking
3. ✅ Reviewer must own the booking
4. ✅ Reviews require admin approval
5. ✅ Rating must be 1-5 stars
6. ✅ Comment required (title optional)
7. ✅ Max 5 images per review
8. ✅ Helpful votes require authentication
9. ✅ Cannot vote on own review

## Testing Checklist

### API Tests
- [ ] Submit review for completed booking
- [ ] Submit review for non-completed booking (should fail)
- [ ] Submit duplicate review (should fail)
- [ ] Submit review without authentication (should fail)
- [ ] Fetch reviews with various filters
- [ ] Vote helpful on review
- [ ] Change helpful vote
- [ ] Remove helpful vote

### UI Tests
- [ ] Display reviews in listing modal
- [ ] Filter by rating
- [ ] Sort by different criteria
- [ ] Load more pagination
- [ ] Submit review with images
- [ ] Submit review without images
- [ ] Display partner response
- [ ] Helpful vote interaction
- [ ] Empty state display
- [ ] Loading state display

### Integration Tests
- [ ] Review appears in listing modal after approval
- [ ] Review counter updates after approval
- [ ] Average rating updates correctly
- [ ] Image upload and display
- [ ] Review helpful count updates
- [ ] Customer can access review form from bookings
- [ ] Cannot review same booking twice

## Known Limitations

1. **Image Storage:** Currently uses Supabase Storage bucket 'listings'. Consider creating dedicated 'reviews' bucket.
2. **Moderation:** Manual admin approval required. Future: Auto-approve trusted users.
3. **Partner Responses:** Backend ready, UI not yet built for partners.
4. **Edit Reviews:** Currently no edit functionality. Consider adding edit window (e.g., 24 hours).
5. **Review Flags:** No spam/abuse reporting yet. Future: Flag inappropriate reviews.
6. **Anonymous Reviews:** Currently shows reviewer email prefix. Consider anonymous option.

## Performance Optimization

**Indexes Created:**
- reviews(listing_id, listing_category, status)
- reviews(booking_id)
- review_helpful_votes(review_id, user_id)
- review_images(review_id, display_order)
- partner_responses(review_id)

**Query Optimization:**
- Pagination with offset/limit
- Eager loading of related data (reviewer, images, votes, responses)
- Helpful count cached in reviews table
- Average rating calculated once per request

## Future Enhancements

1. **Verified Purchase Badge** - Show badge for reviews from actual bookings
2. **Review Photos Grid** - Dedicated photo gallery view
3. **Review Statistics** - Show review count on listing cards
4. **Email Notifications** - Notify partners of new reviews
5. **Review Reminders** - Remind customers to review 24hrs after checkout
6. **Sentiment Analysis** - Auto-categorize reviews (positive/negative/neutral)
7. **Review Templates** - Quick review templates for common experiences
8. **Multi-language** - Support reviews in multiple languages
9. **Video Reviews** - Allow video testimonials
10. **Review Incentives** - Reward customers for leaving detailed reviews

## Contact & Support

For issues or questions about the review system:
- Email: connectshortlet@gmail.com
- Phone: +234 707 851 4349
- WhatsApp: +234 707 851 4349

---

**Last Updated:** January 28, 2025
**Migration File:** `supabase/migrations/20250128_enhanced_review_system.sql`
**Commit:** 37beaa1
