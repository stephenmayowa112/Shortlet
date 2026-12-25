# Review System - Implementation Plan

## 🎯 Overview

Building a comprehensive review system for Shortlet Connect that allows customers to rate and review apartments, cars, and boats after their bookings are completed.

---

## ✅ Database Schema (Ready)

### Main Tables

**1. `reviews` (upgraded from `apartment_reviews`)**
```
review_id          TEXT PRIMARY KEY
booking_ref        TEXT UNIQUE (one review per booking)
listing_id         TEXT (links to listing)
listing_category   TEXT (apartment/car/boat)
customer_name      TEXT
customer_contact   TEXT
rating             INTEGER (1-5 stars)
comment            TEXT (10-1000 characters)
moderation_status  TEXT (pending/published/removed)
moderation_reason  TEXT
moderated_by       TEXT (admin who moderated)
moderated_at       TIMESTAMPTZ
helpful_count      INTEGER (denormalized vote count)
created_at         TIMESTAMPTZ
updated_at         TIMESTAMPTZ
```

**2. `partner_responses` (new)**
```
response_id    TEXT PRIMARY KEY
review_id      TEXT UNIQUE (one response per review)
partner_uid    TEXT
response_text  TEXT (10-500 characters)
created_at     TIMESTAMPTZ
updated_at     TIMESTAMPTZ
```

**3. `review_helpful_votes` (new)**
```
vote_id        TEXT PRIMARY KEY
review_id      TEXT
voter_contact  TEXT (email/phone)
created_at     TIMESTAMPTZ
UNIQUE(review_id, voter_contact) -- One vote per person per review
```

**4. `review_images` (new)**
```
image_id      TEXT PRIMARY KEY
review_id     TEXT
image_url     TEXT
uploaded_at   TIMESTAMPTZ
```

---

## 🔧 Features to Implement

### Phase 1: Core Review System ✅ (Database Ready)

**1.1. Customer Review Submission**
- After booking status = 'completed' or 'checked_out'
- Form: 1-5 star rating + text comment (10-1000 chars)
- Optional: Upload up to 3 photos
- One review per booking (enforced by UNIQUE constraint)
- Status: 'pending' (requires moderation)

**1.2. Review Display on Listings**
- Show published reviews on listing detail page
- Display: Rating, comment, customer name, date
- Show partner response if exists
- Show "X people found this helpful" count
- Order: Most helpful first, then most recent

**1.3. Review Moderation (Admin)**
- Ops Admin & Super Admin can moderate
- Actions: Approve (publish), Remove (with reason)
- Review queue in admin dashboard
- Filter: Pending, Published, Removed

### Phase 2: Partner Features

**2.1. Partner Response**
- Partners can respond to published reviews
- One response per review (can edit existing)
- 10-500 character limit
- Visible under review

**2.2. Partner Review Dashboard**
- View all reviews for their listings
- See average rating per listing
- Respond to reviews
- See moderation status

### Phase 3: Customer Interactions

**3.1. Helpful Votes**
- "Was this helpful?" button on reviews
- Customers can vote once per review
- Tracks voter by email/phone (anonymous)
- Updates helpful_count automatically

**3.2. Review Images**
- Upload up to 3 images per review
- Display in gallery under review
- Lightbox view on click

### Phase 4: Aggregation & Stats

**4.1. Listing Rating Display**
- Average rating (⭐ 4.5 stars)
- Total review count
- Rating distribution (5 stars: 70%, 4 stars: 20%, etc.)
- Display on listing cards and detail page

**4.2. Review Summary**
- "Recent Reviews" section on homepage
- "Top Rated Apartments" collection
- Partner profile rating (average across all listings)

---

## 📁 Files to Create

### API Endpoints

```
app/api/reviews/
├── route.ts              # GET /api/reviews?listingId=xxx (public published reviews)
├── submit/route.ts       # POST /api/reviews/submit (customer submits review)
├── helpful/route.ts      # POST /api/reviews/helpful (vote helpful)
└── [reviewId]/
    ├── route.ts          # GET /api/reviews/:id (single review with details)
    └── images/route.ts   # POST /api/reviews/:id/images (upload images)

app/api/admin/reviews/
├── route.ts              # GET /api/admin/reviews (all reviews for moderation)
├── moderate/route.ts     # PUT /api/admin/reviews/moderate (approve/remove)
└── stats/route.ts        # GET /api/admin/reviews/stats (review statistics)

app/api/partner/reviews/
├── route.ts              # GET /api/partner/reviews (partner's reviews)
└── respond/route.ts      # POST /api/partner/reviews/respond (add/edit response)
```

### UI Components

```
components/reviews/
├── ReviewList.tsx             # Display list of reviews
├── ReviewCard.tsx             # Single review display
├── ReviewForm.tsx             # Submit review form
├── ReviewRating.tsx           # Star rating display/input
├── ReviewStats.tsx            # Rating distribution chart
├── PartnerResponseForm.tsx    # Partner response form
├── ReviewModerationPanel.tsx  # Admin moderation queue
└── ReviewImageGallery.tsx     # Review images display
```

### Pages

```
app/listing/[id]/reviews/page.tsx  # All reviews for a listing
app/booking/[ref]/review/page.tsx  # Submit review after booking
```

---

## 🎨 UI Design

### Review Card Layout
```
┌─────────────────────────────────────────┐
│ ⭐⭐⭐⭐⭐  5.0                           │
│ John D. • 2 days ago                     │
│                                          │
│ "Amazing apartment! Clean, spacious,     │
│  and exactly as advertised. The host     │
│  was responsive..."                      │
│                                          │
│ [📷 Image] [📷 Image] [📷 Image]        │
│                                          │
│ 👍 15 people found this helpful          │
│                                          │
│ ┌─ Partner Response ─────────────────┐  │
│ │ Thank you for your feedback! We're│  │
│ │ glad you enjoyed your stay.       │  │
│ │ - Shortlet Connect Host           │  │
│ └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Review Submission Form
```
Rate Your Experience
⭐ ⭐ ⭐ ⭐ ☆  4 stars

Write Your Review *
┌─────────────────────────────────────────┐
│ Tell us about your experience...        │
│                                          │
│ (10-1000 characters)                    │
└─────────────────────────────────────────┘

Add Photos (Optional)
[Choose Files] Up to 3 images

[Cancel]  [Submit Review]
```

### Admin Moderation Panel
```
Review Moderation

Filters: [All] [Pending] [Published] [Removed]

┌─────────────────────────────────────────┐
│ 🟡 PENDING • SC-BK-123456               │
│ Apartment: Luxury 3-Bed Lekki            │
│ Customer: Jane Doe                       │
│ Rating: ⭐⭐⭐⭐⭐  5.0                    │
│ "Excellent stay! Highly recommend..."    │
│                                          │
│ [Approve] [Remove with Reason]           │
└─────────────────────────────────────────┘
```

---

## 🔐 Security & Validation

### Review Submission
- ✅ Must have completed booking
- ✅ One review per booking (UNIQUE constraint)
- ✅ Customer name from booking record
- ✅ Rating 1-5 (CHECK constraint)
- ✅ Comment 10-1000 characters (CHECK constraint)
- ✅ Starts as 'pending' (requires moderation)

### Moderation
- ✅ Only ops_admin and super_admin can moderate
- ✅ Record who moderated and when
- ✅ Optional reason for removal
- ✅ Cannot delete reviews (keep for audit)

### Partner Response
- ✅ Only verified partners can respond
- ✅ Can only respond to reviews for their listings
- ✅ One response per review (can edit)
- ✅ 10-500 character limit

### Helpful Votes
- ✅ One vote per customer per review
- ✅ Track by email/phone (anonymous voting)
- ✅ Cannot vote on own review

---

## 📊 Review Statistics

### Per Listing
```typescript
interface ListingReviewStats {
  averageRating: number;      // 4.5
  totalReviews: number;        // 127
  ratingDistribution: {
    5: number;  // 89 (70%)
    4: number;  // 25 (20%)
    3: number;  // 10 (8%)
    2: number;  // 2  (1.5%)
    1: number;  // 1  (0.5%)
  };
  recentReviews: Review[];     // Last 5
}
```

### Update Triggers
- When review status changes to 'published' → update listing stats
- When review is removed → recalculate stats
- Run nightly job to sync all stats

---

## 🚀 Implementation Order

### Sprint 1: Core Functionality (Week 1)
1. ✅ Database migration (done)
2. ✅ TypeScript types (done)
3. API: Submit review endpoint
4. API: Get reviews for listing
5. UI: Review display component
6. UI: Review submission form

### Sprint 2: Moderation (Week 2)
1. API: Admin review moderation
2. UI: Admin moderation panel
3. Add to Admin dashboard
4. Email notifications for new reviews

### Sprint 3: Partner Features (Week 3)
1. API: Partner response endpoints
2. UI: Partner response form
3. Add to Partner dashboard
4. Email notifications for new reviews to partners

### Sprint 4: Enhancements (Week 4)
1. API: Helpful votes
2. UI: Helpful vote button
3. API: Review images
4. UI: Image upload and gallery
5. Review statistics aggregation

---

## 🧪 Testing Checklist

### Customer Flow
- [ ] Submit review after completed booking
- [ ] Cannot submit duplicate review
- [ ] Cannot submit before booking completes
- [ ] Rating and comment validation
- [ ] Image upload works (up to 3)
- [ ] Review appears as 'pending'

### Admin Flow
- [ ] See pending reviews in queue
- [ ] Approve review → becomes 'published'
- [ ] Remove review with reason
- [ ] Cannot delete reviews permanently
- [ ] Moderation audit trail

### Partner Flow
- [ ] See reviews for own listings
- [ ] Respond to published review
- [ ] Edit existing response
- [ ] Cannot respond to removed reviews

### Public Display
- [ ] Only published reviews visible
- [ ] Rating displayed correctly
- [ ] Partner response shows under review
- [ ] Helpful count displays
- [ ] Images display in gallery
- [ ] Most helpful reviews shown first

---

## 📝 Next Steps

1. **Run Database Migration:**
   ```sql
   -- supabase/migrations/20250128_enhanced_review_system.sql
   ```

2. **Create API Endpoints** (start with submit and get)

3. **Build Review Components** (display first, then form)

4. **Integrate into Listing Pages**

5. **Add Admin Moderation**

6. **Add Partner Response**

7. **Add Helpful Votes & Images**

---

## 🎯 Success Metrics

- ✅ Customers can submit reviews after bookings
- ✅ Reviews require moderation before publishing
- ✅ Partners can respond to reviews
- ✅ Listings show accurate average ratings
- ✅ Review images display properly
- ✅ Helpful votes work correctly
- ✅ Admin moderation queue is manageable
- ✅ Review system improves trust and transparency

---

**Status:** Database schema ready, ready to build API and UI components
**Next:** Create review submission and display APIs
