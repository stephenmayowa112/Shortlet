-- ============================================================================
-- Migration: Enhanced Review System
-- Date: 2025-01-28
-- Purpose: Upgrade apartment_reviews to support all listing categories
--          Add partner responses, helpful votes, and review images
-- ============================================================================

-- ============================================================================
-- Step 1: Rename apartment_reviews to reviews (supports all categories)
-- ============================================================================

-- Check if apartment_reviews exists, if so migrate it
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'apartment_reviews') THEN
    -- Rename table
    ALTER TABLE apartment_reviews RENAME TO reviews;
    
    -- Update constraint names
    ALTER INDEX IF EXISTS apartment_reviews_pkey RENAME TO reviews_pkey;
    ALTER INDEX IF EXISTS apartment_reviews_booking_ref_key RENAME TO reviews_booking_ref_key;
  END IF;
END $$;

-- Create reviews table if it doesn't exist
CREATE TABLE IF NOT EXISTS reviews (
  review_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  booking_ref TEXT NOT NULL UNIQUE,
  listing_id TEXT NOT NULL,
  listing_category TEXT NOT NULL CHECK (listing_category IN ('apartment', 'car', 'boat')),
  customer_name TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (char_length(comment) >= 10 AND char_length(comment) <= 1000),
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'published', 'removed')),
  moderation_reason TEXT,
  moderated_by TEXT,
  moderated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add new columns to reviews table
ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS listing_category TEXT CHECK (listing_category IN ('apartment', 'car', 'boat')),
ADD COLUMN IF NOT EXISTS customer_name TEXT,
ADD COLUMN IF NOT EXISTS customer_contact TEXT,
ADD COLUMN IF NOT EXISTS moderated_by TEXT,
ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Update existing reviews with listing_category from bookings
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reviews' AND column_name = 'listing_category') THEN
    UPDATE reviews r
    SET listing_category = b.category
    FROM bookings b
    WHERE r.booking_ref = b.booking_ref
      AND r.listing_category IS NULL;
  END IF;
END $$;

-- ============================================================================
-- Step 2: Create partner_responses table
-- ============================================================================

CREATE TABLE IF NOT EXISTS partner_responses (
  response_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  review_id TEXT NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
  partner_uid TEXT NOT NULL,
  response_text TEXT NOT NULL CHECK (char_length(response_text) >= 10 AND char_length(response_text) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(review_id) -- One response per review
);

-- ============================================================================
-- Step 3: Create review_helpful_votes table
-- ============================================================================

CREATE TABLE IF NOT EXISTS review_helpful_votes (
  vote_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  review_id TEXT NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
  voter_contact TEXT NOT NULL, -- Email or phone of voter
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(review_id, voter_contact) -- One vote per person per review
);

-- ============================================================================
-- Step 4: Create review_images table
-- ============================================================================

CREATE TABLE IF NOT EXISTS review_images (
  image_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  review_id TEXT NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Step 5: Add indexes for performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_reviews_moderation_status ON reviews(moderation_status);
CREATE INDEX IF NOT EXISTS idx_reviews_listing_published ON reviews(listing_id, moderation_status) WHERE moderation_status = 'published';
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_partner_responses_review_id ON partner_responses(review_id);
CREATE INDEX IF NOT EXISTS idx_review_helpful_votes_review_id ON review_helpful_votes(review_id);
CREATE INDEX IF NOT EXISTS idx_review_images_review_id ON review_images(review_id);

-- ============================================================================
-- Step 6: Add helpful_count column to reviews (denormalized counter)
-- ============================================================================

ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS helpful_count INTEGER NOT NULL DEFAULT 0;

-- ============================================================================
-- Step 7: Create trigger to update helpful_count
-- ============================================================================

CREATE OR REPLACE FUNCTION update_review_helpful_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE reviews 
    SET helpful_count = helpful_count + 1 
    WHERE review_id = NEW.review_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE reviews 
    SET helpful_count = GREATEST(0, helpful_count - 1) 
    WHERE review_id = OLD.review_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_helpful_count ON review_helpful_votes;
CREATE TRIGGER trigger_update_helpful_count
  AFTER INSERT OR DELETE ON review_helpful_votes
  FOR EACH ROW
  EXECUTE FUNCTION update_review_helpful_count();

-- ============================================================================
-- Step 8: Create trigger to update reviews.updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_reviews_updated_at ON reviews;
CREATE TRIGGER trigger_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_reviews_updated_at();

-- ============================================================================
-- Step 9: Enable Row Level Security
-- ============================================================================

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_helpful_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_images ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Step 10: Create RLS Policies
-- ============================================================================

-- Reviews: Anyone can read published reviews
DROP POLICY IF EXISTS "Anyone can view published reviews" ON reviews;
CREATE POLICY "Anyone can view published reviews"
  ON reviews FOR SELECT
  USING (moderation_status = 'published');

-- Reviews: Super admins and ops admins can see all
DROP POLICY IF EXISTS "Admins can view all reviews" ON reviews;
CREATE POLICY "Admins can view all reviews"
  ON reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.uid::text = auth.uid()::text
      AND users.role IN ('super_admin', 'operational_admin')
      AND users.status = 'active'
    )
  );

-- Reviews: Admins can moderate (update)
DROP POLICY IF EXISTS "Admins can moderate reviews" ON reviews;
CREATE POLICY "Admins can moderate reviews"
  ON reviews FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.uid::text = auth.uid()::text
      AND users.role IN ('super_admin', 'operational_admin')
      AND users.status = 'active'
    )
  );

-- Partner Responses: Anyone can read responses for published reviews
DROP POLICY IF EXISTS "Anyone can view partner responses" ON partner_responses;
CREATE POLICY "Anyone can view partner responses"
  ON partner_responses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM reviews 
      WHERE reviews.review_id = partner_responses.review_id 
      AND reviews.moderation_status = 'published'
    )
  );

-- Review Helpful Votes: Anyone can read vote counts
DROP POLICY IF EXISTS "Anyone can view helpful votes" ON review_helpful_votes;
CREATE POLICY "Anyone can view helpful votes"
  ON review_helpful_votes FOR SELECT
  USING (true);

-- Review Images: Anyone can view images for published reviews
DROP POLICY IF EXISTS "Anyone can view review images" ON review_images;
CREATE POLICY "Anyone can view review images"
  ON review_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM reviews 
      WHERE reviews.review_id = review_images.review_id 
      AND reviews.moderation_status = 'published'
    )
  );

-- ============================================================================
-- Step 11: Add comments for documentation
-- ============================================================================

COMMENT ON TABLE reviews IS 'Customer reviews for completed bookings (apartments, cars, boats)';
COMMENT ON COLUMN reviews.listing_category IS 'Category of listing being reviewed';
COMMENT ON COLUMN reviews.moderation_status IS 'pending (default), published (visible), removed (hidden)';
COMMENT ON COLUMN reviews.helpful_count IS 'Denormalized count of helpful votes';

COMMENT ON TABLE partner_responses IS 'Partner responses to customer reviews (one per review)';
COMMENT ON TABLE review_helpful_votes IS 'Helpful votes on reviews from customers';
COMMENT ON TABLE review_images IS 'Images uploaded with reviews (optional)';

-- ============================================================================
-- Migration Complete
-- ============================================================================

-- Summary:
-- - Renamed apartment_reviews → reviews (or created if missing)
-- - Added columns: listing_category, customer_name, customer_contact, moderated_by, moderated_at, helpful_count
-- - Created partner_responses table (one response per review)
-- - Created review_helpful_votes table (customers can vote helpful)
-- - Created review_images table (optional photos with reviews)
-- - Added indexes for performance
-- - Added triggers for helpful_count and updated_at
-- - Enabled RLS with policies for public read, admin moderation
-- - Ready for complete review system implementation
