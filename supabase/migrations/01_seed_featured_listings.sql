-- ============================================================================
-- Seed Featured Collection Listings
-- These are the 5 demo listings that appear in "Featured Collection"
-- ============================================================================

-- Insert seed users first (required for foreign keys)
INSERT INTO users (uid, role, status, display_name, email, created_at) VALUES
  ('partner_wave', 'partner', 'active', 'Wave Properties', 'wave@shortletconnect.internal', NOW()),
  ('partner_lush', 'partner', 'active', 'Lush Homes', 'lush@shortletconnect.internal', NOW()),
  ('partner_elite', 'partner', 'active', 'Elite Motors', 'elite@shortletconnect.internal', NOW()),
  ('partner_azure', 'partner', 'active', 'Azure Yachts', 'azure@shortletconnect.internal', NOW())
ON CONFLICT (uid) DO NOTHING;

-- Insert partner profiles
INSERT INTO partner_profiles (
  partner_uid, display_name, business_type, email, phone,
  verification_status, legal_name, display_attribution,
  id_type, private_id_doc_ref, channel_verified,
  bank_code, bank_name, account_number, account_name
) VALUES
  (
    'partner_wave', 'Wave Properties', 'agent',
    'wave@shortletconnect.internal', '+2348012345001',
    'approved', 'Wave Properties Ltd', 'Wave Properties',
    'nin_slip', 'doc_wave_nin', TRUE,
    '058', 'GTBank', '0123456789', 'Wave Properties Ltd'
  ),
  (
    'partner_lush', 'Lush Homes', 'agent',
    'lush@shortletconnect.internal', '+2348012345002',
    'approved', 'Lush Homes Ltd', 'Lush Homes',
    'nin_slip', 'doc_lush_nin', TRUE,
    '058', 'GTBank', '0123456790', 'Lush Homes Ltd'
  ),
  (
    'partner_elite', 'Elite Motors', 'agent',
    'elite@shortletconnect.internal', '+2348012345003',
    'approved', 'Elite Motors Ltd', 'Elite Motors',
    'nin_slip', 'doc_elite_nin', TRUE,
    '058', 'GTBank', '0123456791', 'Elite Motors Ltd'
  ),
  (
    'partner_azure', 'Azure Yachts', 'agent',
    'azure@shortletconnect.internal', '+2348012345004',
    'approved', 'Azure Yachts Ltd', 'Azure Yachts',
    'nin_slip', 'doc_azure_nin', TRUE,
    '058', 'GTBank', '0123456792', 'Azure Yachts Ltd'
  )
ON CONFLICT (partner_uid) DO NOTHING;

-- Insert private listings (required for public_listings foreign key)
INSERT INTO private_listings (
  listing_id, partner_uid, category, status, originator_display_name,
  title, summary, city, area, rate_kobo, caution_fee_kobo, rental_basis,
  specs, feature_ids, watermarked_photos, verified_property_badge, created_at
) VALUES
  -- Apartment 1: Luxury 3BR Penthouse
  (
    'SC-APT-101', 'partner_wave', 'apartment', 'approved', 'Wave Properties',
    'Luxury 3BR Penthouse in Lekki Phase 1',
    'Experience unparalleled luxury in this stunning 3-bedroom penthouse with panoramic Lagos views. Features marble floors, smart home automation, and 24/7 concierge service.',
    'Lagos', 'Lekki Phase 1', 85000000, 10000000, 'per_night',
    '{"bedrooms": 3, "bathrooms": 3, "square_meters": 180, "floor_level": "Penthouse"}',
    ARRAY['wifi', 'air_conditioning', 'gym', 'swimming_pool', 'parking', 'security'],
    ARRAY['/images/apt-101-1.jpg', '/images/apt-101-2.jpg', '/images/apt-101-3.jpg'],
    TRUE, NOW()
  ),
  -- Apartment 2: Cozy 2BR in Victoria Island
  (
    'SC-APT-102', 'partner_wave', 'apartment', 'approved', 'Wave Properties',
    'Cozy 2BR Apartment in Victoria Island',
    'Modern 2-bedroom apartment in the heart of Victoria Island. Perfect for business travelers with high-speed internet and proximity to major corporate offices.',
    'Lagos', 'Victoria Island', 55000000, 8000000, 'per_night',
    '{"bedrooms": 2, "bathrooms": 2, "square_meters": 120, "floor_level": "5th Floor"}',
    ARRAY['wifi', 'air_conditioning', 'parking', 'security', 'generator'],
    ARRAY['/images/apt-102-1.jpg', '/images/apt-102-2.jpg'],
    TRUE, NOW()
  ),
  -- Apartment 3: Spacious 4BR in Banana Island
  (
    'SC-APT-103', 'partner_lush', 'apartment', 'approved', 'Lush Homes',
    'Spacious 4BR Villa in Banana Island',
    'Exclusive 4-bedroom villa on prestigious Banana Island. Features private pool, home cinema, and direct waterfront access. The epitome of luxury living.',
    'Lagos', 'Banana Island', 150000000, 15000000, 'per_night',
    '{"bedrooms": 4, "bathrooms": 5, "square_meters": 350, "floor_level": "Villa"}',
    ARRAY['wifi', 'air_conditioning', 'gym', 'swimming_pool', 'parking', 'security', 'home_cinema', 'waterfront'],
    ARRAY['/images/apt-103-1.jpg', '/images/apt-103-2.jpg', '/images/apt-103-3.jpg', '/images/apt-103-4.jpg'],
    TRUE, NOW()
  ),
  -- Car: Luxury SUV
  (
    'SC-CAR-201', 'partner_elite', 'car', 'approved', 'Elite Motors',
    'Mercedes-Benz GLE 450 - Luxury SUV with Chauffeur',
    'Experience luxury travel in Lagos with our pristine Mercedes-Benz GLE 450. Professional chauffeur included. Perfect for business meetings, airport transfers, and special occasions.',
    'Lagos', 'Lekki', 25000000, 5000000, 'per_day',
    '{"year": 2023, "make": "Mercedes-Benz", "model": "GLE 450", "color": "Black", "seats": 5, "transmission": "Automatic"}',
    ARRAY['air_conditioning', 'leather_seats', 'bluetooth', 'gps', 'chauffeur'],
    ARRAY['/images/car-201-1.jpg', '/images/car-201-2.jpg'],
    TRUE, NOW()
  ),
  -- Boat: Luxury Yacht
  (
    'SC-BOAT-301', 'partner_azure', 'boat', 'approved', 'Azure Yachts',
    'Azure Dream - 45ft Luxury Yacht for Lagos Marina',
    'Sail in style aboard the Azure Dream, a magnificent 45-foot luxury yacht. Perfect for corporate events, celebrations, or romantic sunset cruises. Includes crew and refreshments.',
    'Lagos', 'Lagos Marina', 120000000, 20000000, 'per_day',
    '{"length_feet": 45, "type": "Motor Yacht", "capacity": 12, "cabins": 2, "year": 2022}',
    ARRAY['wifi', 'air_conditioning', 'sound_system', 'kitchen', 'bathroom', 'crew', 'life_jackets'],
    ARRAY['/images/boat-301-1.jpg', '/images/boat-301-2.jpg', '/images/boat-301-3.jpg'],
    TRUE, NOW()
  )
ON CONFLICT (listing_id) DO NOTHING;

-- Insert corresponding public listings (auto-approved)
INSERT INTO public_listings (
  listing_id, category, status, title, summary, city, area, rate_kobo,
  rental_basis, caution_fee_kobo, originator_display_name, verified_property_badge,
  specs, feature_ids, watermarked_photos, originator_partner_uid, created_at
)
SELECT 
  listing_id, category, 'approved', title, summary, city, area, rate_kobo,
  rental_basis, caution_fee_kobo, originator_display_name, verified_property_badge,
  specs, feature_ids, watermarked_photos, partner_uid, created_at
FROM private_listings
WHERE listing_id IN ('SC-APT-101', 'SC-APT-102', 'SC-APT-103', 'SC-CAR-201', 'SC-BOAT-301')
ON CONFLICT (listing_id) DO NOTHING;

-- Insert feature catalogue
INSERT INTO feature_catalogue (feature_id, label, feature_group, active, sort_order) VALUES
  ('wifi', 'WiFi', 'amenities', TRUE, 1),
  ('air_conditioning', 'Air Conditioning', 'amenities', TRUE, 2),
  ('gym', 'Gym', 'amenities', TRUE, 3),
  ('swimming_pool', 'Swimming Pool', 'amenities', TRUE, 4),
  ('parking', 'Parking', 'amenities', TRUE, 5),
  ('security', '24/7 Security', 'amenities', TRUE, 6),
  ('generator', 'Generator', 'amenities', TRUE, 7),
  ('home_cinema', 'Home Cinema', 'amenities', TRUE, 8),
  ('waterfront', 'Waterfront Access', 'amenities', TRUE, 9),
  ('leather_seats', 'Leather Seats', 'vehicle', TRUE, 10),
  ('bluetooth', 'Bluetooth', 'vehicle', TRUE, 11),
  ('gps', 'GPS Navigation', 'vehicle', TRUE, 12),
  ('chauffeur', 'Professional Chauffeur', 'vehicle', TRUE, 13),
  ('sound_system', 'Premium Sound System', 'boat', TRUE, 14),
  ('kitchen', 'Galley Kitchen', 'boat', TRUE, 15),
  ('bathroom', 'Bathroom', 'boat', TRUE, 16),
  ('crew', 'Professional Crew', 'boat', TRUE, 17),
  ('life_jackets', 'Life Jackets', 'boat', TRUE, 18)
ON CONFLICT (feature_id) DO NOTHING;

-- Insert system config
INSERT INTO system_config (config_key) VALUES ('default')
ON CONFLICT (config_key) DO NOTHING;
