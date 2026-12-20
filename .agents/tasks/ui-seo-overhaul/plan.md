# Implementation Plan: UI/SEO Overhaul for Shortlet Connect

## Overview

This plan implements a comprehensive UI enhancement and SEO infrastructure overhaul for Shortlet Connect, a Next.js 15 marketplace for verified shortlet apartments, cars, and boats in Lagos. The design is inspired by Cocos Keeling Islands website (cocoskeelingislands.com.au) with immersive hero sections, interactive category cards, testimonials, and trust signals, while maintaining the existing tech stack and functionality.

**Key Constraints:**
- Preserve all existing business logic, API routes, and repository layers
- Maintain existing animations with Framer Motion
- Keep existing color palette: bg-[#F8F7F4], text-[#111318], accent-[#D4A259]
- Build on top of existing MarketplaceView structure
- Use existing demo data for testimonials
- Target Lighthouse Performance score: 90+

---

## Implementation Plan

### Part A: UI Enhancement

- [ ] 1. Create TestimonialsSection component with carousel functionality
      **What:** Build a new testimonials carousel component with auto-rotate (6s) and manual navigation. Use Framer Motion for smooth transitions between testimonial cards. Each card displays: quote, name, location/context, optional avatar.
      **Files:**
      - `components/TestimonialsSection.tsx` (new)
      **Sample testimonials:** Use seed data or create placeholder testimonials about: verified listings, live video inspections, no double-booking, smooth booking process (e.g., "The live video inspection gave me complete confidence before booking. No surprises!" - Adaeze, Lekki resident)
      **Verify:** Run `npm run build` and confirm no TypeScript errors. Visually test the carousel with `npm run dev` - check auto-rotation, manual navigation arrows, responsive layout on mobile (375px), tablet (768px), desktop (1024px).

- [ ] 2. Create TrustSection component with three-column trust signals
      **What:** Build a new trust signals component with 3-column grid (stacks to 1 column on mobile). Three trust signals with icons from lucide-react:
      - "Verified Only" - ShieldCheck icon - "Every listing manually approved by our team"
      - "See Before You Pay" - Video icon - "Live video inspection guarantee before payment"
      - "No Double Booking" - Calendar icon - "Atomic slot locking technology prevents conflicts"
      **Files:**
      - `components/TrustSection.tsx` (new)
      **Design:** Clean, minimal with large icons (w-8 h-8), heading (font-display, text-lg, font-semibold), and description (text-sm, text-stone-600). Use existing color palette.
      **Verify:** Run `npm run build` and confirm no TypeScript errors. Test responsive layout at 375px, 768px, 1024px breakpoints.

- [ ] 3. Create SkeletonCard component for consistent loading states
      **What:** Build reusable skeleton component for listing cards with shimmer effect. Matches the aspect ratio and layout of actual listing cards (4:3 image area, metadata section, pricing section). Use CSS animation for shimmer effect.
      **Files:**
      - `components/SkeletonCard.tsx` (new)
      **Verify:** Run `npm run build` and confirm component compiles. Test by temporarily rendering in MarketplaceView before listings load.

- [ ] 4. Enhance MarketplaceView hero section with full-screen immersive design
      **What:** Transform the existing hero section (lines 196-304 in MarketplaceView.tsx) into a full-height immersive experience:
      - Increase min-height to min-h-[500px] sm:min-h-[600px] lg:min-h-[700px] for more dramatic presence
      - Replace `<img>` with Next.js `<Image>` component from 'next/image' for the hero image
      - Add proper width={1920} height={1080} and priority attribute to hero image
      - Update hero copy: main headline "Verified Apartments, Cars & Boats in Lagos" and subheadline "See your apartment on live video before you pay. No double booking. Upfront Naira pricing."
      - Enhance CTA buttons with better spacing and prominence
      - Add smooth scroll behavior to "Book Verified Apartment" button (already implemented via handleBookVerifiedApartment)
      **Files:**
      - `components/MarketplaceView.tsx` (modify hero section, lines ~196-304)
      **Verify:** Run `npm run build` to confirm Next.js Image optimization is configured. Test hero at multiple viewport sizes (375px, 768px, 1024px, 1440px). Verify image loads with priority and CTA scrolls smoothly to listings.

- [ ] 5. Enhance category cards section with Cocos-inspired interactive design
      **What:** Update the existing category quick-entry strip (lines ~506-561 in MarketplaceView.tsx) with enhanced hover effects and better copy:
      - Add hover effects: `hover:shadow-lg hover:-translate-y-1 transition-all duration-200`
      - Update subtitles to be more compelling:
        * Apartments: "Lekki, Ikoyi & Victoria Island · {count} verified properties"
        * Cars: "Chauffeur-driven luxury fleet · {count} available"
        * Boats: "Private lagoon yacht charters · {count} available"
      - Add ArrowRight icon to each card bottom-right for "Explore →" visual cue
      **Files:**
      - `components/MarketplaceView.tsx` (modify category cards section, lines ~506-561)
      **Verify:** Run `npm run build`. Test hover states and transitions. Verify counts display dynamically from categoryCounts computed value.

- [ ] 6. Integrate TestimonialsSection and TrustSection into MarketplaceView
      **What:** Add the new testimonials and trust sections to MarketplaceView after the category cards but before the Featured Collection:
      - Insert TrustSection after category cards section (after line ~561)
      - Insert TestimonialsSection after TrustSection
      - Wrap both in proper semantic sections with max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 spacing
      **Files:**
      - `components/MarketplaceView.tsx` (add imports and integrate sections)
      **Verify:** Run `npm run build`. Test full page flow: hero → category cards → trust section → testimonials → listings collection. Verify spacing is consistent.

- [ ] 7. Replace skeleton loading states in CustomerBookingsView and PortalsContainer
      **What:** Update loading states in dynamically imported components to use proper skeleton screens instead of plain text:
      - CustomerBookingsView: Replace "Loading your bookings..." with skeleton cards grid
      - PortalsContainer: Replace "Loading workspace portals..." with skeleton content
      - Use SkeletonCard component created in step 3
      **Files:**
      - `app/page.tsx` (update loading components for dynamic imports, lines ~24-28, ~31-39, ~42-50)
      **Verify:** Run `npm run dev` and test navigation to bookings and portals views. Verify skeleton screens appear during loading before actual content renders.

- [ ] 8. Optimize images across all components with Next.js Image component
      **What:** Replace remaining `<img>` tags with Next.js `<Image>` component for better performance:
      - Listing cards in MarketplaceView: Replace img tags (line ~697) with Image component, add loading="lazy", width={800}, height={600}
      - ListingDetailModal: Add blur placeholders for hero images
      - Footer: Keep as-is (no images)
      - Add blur data URLs for key images using plaiceholder or manual base64
      **Files:**
      - `components/MarketplaceView.tsx` (listing card images, line ~697)
      - `components/ListingDetailModal.tsx` (if hero images exist)
      **Note:** Hero image already handled in step 4
      **Verify:** Run `npm run build`. Test that all images load with proper lazy loading. Check Network tab in DevTools for image optimization (WebP format, responsive sizes).

- [ ] 9. Add comprehensive accessibility improvements across all components
      **What:** Enhance accessibility throughout the codebase:
      - Add skip-to-content link in app/page.tsx before Navbar
      - Verify all interactive elements have proper ARIA labels (already mostly present)
      - Ensure keyboard navigation works: test Tab through hero CTAs, category cards, listings, testimonial navigation
      - Verify focus states are visible (add focus-visible:ring-2 focus-visible:ring-[#9A6B32] where missing)
      - Ensure proper heading hierarchy: h1 (hero), h2 (sections), h3 (cards)
      - Add alt text validation: hero image, listing images (already present)
      - Test color contrast with WCAG AA standards (existing palette already meets this)
      **Files:**
      - `app/page.tsx` (add skip-to-content link)
      - `components/MarketplaceView.tsx` (verify ARIA labels and focus states)
      - `components/TestimonialsSection.tsx` (ensure carousel controls are keyboard accessible)
      - `components/TrustSection.tsx` (verify semantic HTML)
      **Verify:** Run `npm run build`. Test keyboard navigation through entire app. Use Chrome DevTools Lighthouse Accessibility audit and aim for 95+ score.

### Part B: SEO Infrastructure

- [ ] 10. Create dynamic per-listing pages with SEO-friendly routes
      **What:** Create a new dynamic route for individual listings with server-side metadata generation:
      - Create `app/listing/[id]/page.tsx` with async generateMetadata function
      - Fetch listing data server-side from public listings API
      - Generate unique title: "[Listing Title] - Shortlet Connect"
      - Generate description from listing.title + first 100 chars of features/specs
      - Add OpenGraph images per listing (listing's first watermarked photo)
      - Add canonical URL per listing
      - Render ListingDetailModal content as a full page (not modal) for SEO crawlability
      - Add breadcrumb navigation: Home > Category > Listing
      **Files:**
      - `app/listing/[id]/page.tsx` (new)
      **Verify:** Run `npm run build`. Test dynamic route: navigate to /listing/SC-APT-101 (or any valid listing ID). Verify meta tags in page source (view-source:). Check OpenGraph preview with opengraph.xyz.

- [ ] 11. Create structured data utility and add Product schema for listings
      **What:** Build utility to generate JSON-LD structured data for listings and site-wide schemas:
      - Create `lib/seo/structured-data.ts` with functions:
        * generateProductSchema(listing): Product schema with name, price, image, rating, availability
        * generateBreadcrumbSchema(items): BreadcrumbList schema
        * generateLocalBusinessSchema(): LocalBusiness schema for Shortlet Connect
      - Add Product schema to individual listing pages
      - Add BreadcrumbList schema to listing pages
      - Update app/layout.tsx to include LocalBusiness schema in addition to existing Organization
      **Files:**
      - `lib/seo/structured-data.ts` (new)
      - `app/listing/[id]/page.tsx` (add Product and Breadcrumb schemas)
      - `app/layout.tsx` (add LocalBusiness schema to existing STRUCTURED_DATA)
      **Verify:** Run `npm run build`. Test with Google Rich Results Test (search.google.com/test/rich-results) for a listing page. Verify Product schema passes validation.

- [ ] 12. Enhance dynamic sitemap with per-listing URLs
      **What:** Expand existing app/sitemap.ts to include all public approved listings:
      - Fetch public listings server-side (use existing `/api/listings/public` endpoint)
      - Add entry for each approved listing: url: `${baseUrl}/listing/${listingId}`, lastModified, changefreq: 'weekly', priority: 0.8
      - Add static pages: `/` (priority 1.0), `/policies/about`, `/policies/contact`, `/policies/terms`, `/policies/privacy`, `/policies/booking_rules` (all priority 0.5)
      - Keep existing homepage entry
      **Files:**
      - `app/sitemap.ts` (expand from current 1 entry to include all listings and policy pages)
      **Verify:** Run `npm run build`. Navigate to /sitemap.xml and verify it contains homepage, all listing URLs, and policy pages. Check format is valid XML.

- [ ] 13. Update robots.txt to allow listing pages and disallow portals
      **What:** Enhance existing app/robots.ts to properly guide crawlers:
      - Keep existing allow: "/" and disallow: ["/api/", "/private_media/", "/private_id_docs/"]
      - Add disallow: ["/portals"] to block Partner/Admin portals from search
      - Ensure sitemap points to full URL: `${baseUrl}/sitemap.xml`
      - Verify user agent "*" is set
      **Files:**
      - `app/robots.ts` (add /portals to disallow array)
      **Verify:** Run `npm run build`. Navigate to /robots.txt and verify rules are correct. Test that sitemap URL is absolute.

- [ ] 14. Enhance metadata in app/layout.tsx with geo-targeting and long-tail keywords
      **What:** Improve existing metadata for better SEO:
      - Add more long-tail keywords: "luxury shortlet apartments Ikoyi", "verified shortlets Lekki Phase 1", "chauffeur car rental Victoria Island Lagos", "private yacht charter Lagos lagoon", "no double booking Lagos apartments"
      - Add geo meta tags in head: `<meta name="geo.region" content="NG-LA" />`, `<meta name="geo.placename" content="Lagos" />`
      - Add author: "Shortlet Connect Nigeria"
      - Improve OpenGraph description to be more compelling (keep under 155 chars)
      - Ensure Twitter card meta is complete
      - Verify viewport and theme-color (already set correctly)
      **Files:**
      - `app/layout.tsx` (update metadata object, add geo meta tags in head)
      **Verify:** Run `npm run build`. View page source and verify new meta tags are present. Test OpenGraph preview with opengraph.xyz.

- [ ] 15. Optimize next.config.ts for performance and SEO
      **What:** Enhance existing next.config.ts with performance optimizations:
      - Verify image optimization is enabled (already configured for picsum.photos)
      - Add image domains for listing photos if served from external CDN (currently served via /api/media/public)
      - Ensure compression is enabled (Next.js does this by default)
      - Add caching headers for static assets in headers() - extend existing headers with cache-control for images: "public, max-age=31536000, immutable"
      - Verify output: 'standalone' for optimal deployment (already set)
      - Keep existing CSP and security headers
      **Files:**
      - `next.config.ts` (add image caching headers, verify image config)
      **Verify:** Run `npm run build`. Check build output for image optimization stats. Deploy to Vercel staging and check response headers for static assets include cache-control.

- [ ] 16. Optimize Core Web Vitals across the application
      **What:** Apply performance optimizations to meet Core Web Vitals targets:
      - **Largest Contentful Paint (LCP):** Hero image already has priority in step 4. Add preconnect for critical origins in app/layout.tsx head.
      - **Cumulative Layout Shift (CLS):** Add explicit width/height to all images (steps 4, 8). Ensure skeleton loaders match final content dimensions (step 3, 7).
      - **First Input Delay (FID):** Verify dynamic imports for heavy components (already implemented for ListingDetailModal, CustomerBookingsView, PortalsContainer, LegalPagesView).
      - Add font-display: swap in globals.css for custom fonts (already using next/font/google which does this automatically)
      - Minimize layout shifts: ensure hero height is consistent, search panel doesn't cause jumps
      **Files:**
      - `app/layout.tsx` (add preconnect links for critical origins in head)
      - `app/globals.css` (verify font-display, add if missing)
      - `components/MarketplaceView.tsx` (verify no layout shifts in hero/search)
      **Verify:** Run `npm run build`. Test with Lighthouse in Chrome DevTools. Target scores: Performance 90+, LCP < 2.5s, CLS < 0.1, FID < 100ms. Test on mobile and desktop.

### Part C: Content & Copy Improvements

- [ ] 17. Update hero copy and CTA text in MarketplaceView
      **What:** Already covered in step 4, but verify all copy matches requirements:
      - Main headline: "Verified Apartments, Cars & Boats in Lagos"
      - Subheadline: "See your apartment on live video before you pay. No double booking. Upfront Naira pricing."
      - Primary CTA: "Book Verified Apartment"
      - Secondary CTA: "Chat on WhatsApp" (already correct with MessageCircle icon)
      **Files:**
      - `components/MarketplaceView.tsx` (verify copy from step 4)
      **Verify:** Run `npm run dev`. Visually confirm copy matches requirements. Check text wrapping on mobile.

- [ ] 18. Update category card subtitles with dynamic counts
      **What:** Already covered in step 5, but verify implementation:
      - Apartments: "Lekki, Ikoyi & Victoria Island · {categoryCounts.apartment} verified properties"
      - Cars: "Chauffeur-driven luxury fleet · {categoryCounts.car} available"
      - Boats: "Private lagoon yacht charters · {categoryCounts.boat} available"
      **Files:**
      - `components/MarketplaceView.tsx` (verify from step 5)
      **Verify:** Run `npm run dev`. Verify counts update dynamically based on publicListings data.

- [ ] 19. Verify trust section copy matches requirements
      **What:** Already covered in step 2, but confirm exact copy:
      - "Verified Only" - "Every listing manually approved by our team"
      - "See Before You Pay" - "Live video inspection guarantee before payment"
      - "No Double Booking" - "Atomic slot locking technology prevents conflicts"
      **Files:**
      - `components/TrustSection.tsx` (verify from step 2)
      **Verify:** Run `npm run dev`. Visually confirm copy.

- [ ] 20. Add social media links to Footer (optional enhancement)
      **What:** Enhance existing Footer with social media links if brand accounts exist:
      - Add social links section with Instagram, Twitter/X, Facebook icons (lucide-react)
      - Only add if systemConfig or environment provides social URLs (otherwise skip)
      - Add newsletter signup field if email marketing is planned (otherwise skip)
      - Verify all existing policy links work (already implemented correctly)
      **Files:**
      - `components/Footer.tsx` (optional enhancement)
      **Verify:** Run `npm run build`. If social links added, test that they open in new tab with rel="noopener noreferrer".

---

## Digest: Files Modified and Test Coverage

### New Files Created

1. **components/TestimonialsSection.tsx**
   - New carousel component with auto-rotate and manual navigation
   - Uses Framer Motion for transitions
   - Test: Visual inspection with `npm run dev`, test carousel controls and auto-rotation

2. **components/TrustSection.tsx**
   - New 3-column trust signals grid
   - Responsive design with icons and descriptions
   - Test: Visual inspection at breakpoints 375px, 768px, 1024px

3. **components/SkeletonCard.tsx**
   - Reusable skeleton loader with shimmer effect
   - Matches listing card dimensions
   - Test: Render in place of actual cards temporarily to verify layout

4. **app/listing/[id]/page.tsx**
   - Dynamic route for individual listings
   - Server-side metadata generation
   - Product schema and breadcrumbs
   - Test: Navigate to /listing/[valid-id], verify meta tags in page source

5. **lib/seo/structured-data.ts**
   - Utility functions for JSON-LD schema generation
   - Product, Breadcrumb, LocalBusiness schemas
   - Test: Validate output with Google Rich Results Test

### Files Modified

1. **components/MarketplaceView.tsx** (lines 196-304, 506-561, ~697, plus new sections)
   - Enhanced hero section with Next.js Image and improved copy
   - Enhanced category cards with hover effects and dynamic counts
   - Replaced img tags with Image component for listing cards
   - Integrated TestimonialsSection and TrustSection
   - Test: Full marketplace view flow, test responsive design and interactions

2. **app/page.tsx** (lines ~24-50)
   - Updated loading states for dynamic imports to use skeleton screens
   - Added skip-to-content link for accessibility
   - Test: Navigate between views and verify skeleton loaders appear

3. **app/layout.tsx**
   - Added geo meta tags and enhanced keywords
   - Added LocalBusiness structured data
   - Added preconnect links for performance
   - Test: View page source, verify new meta tags and schemas

4. **app/sitemap.ts**
   - Expanded to include all approved listing URLs and policy pages
   - Test: Navigate to /sitemap.xml, verify all URLs present

5. **app/robots.ts**
   - Added /portals to disallow list
   - Test: Navigate to /robots.txt, verify rules

6. **next.config.ts**
   - Added image caching headers
   - Verified image optimization config
   - Test: Build and check headers in network tab

7. **components/Footer.tsx** (optional)
   - Social media links (if applicable)
   - Test: Verify links open correctly

### Build and Test Commands

**Build Command:** `npm run build`
- Verifies TypeScript compilation
- Checks Next.js optimizations
- Validates all imports and exports

**Development Server:** `npm run dev`
- Test all UI changes interactively
- Verify responsive design at breakpoints: 375px, 768px, 1024px, 1440px
- Test keyboard navigation and accessibility

**Lint:** `npm run lint`
- Ensure code quality standards

**Lighthouse Audit:**
- Run in Chrome DevTools on built site
- Target: Performance 90+, Accessibility 95+, SEO 100, Best Practices 100
- Verify Core Web Vitals: LCP < 2.5s, FID < 100ms, CLS < 0.1

**SEO Validation:**
- Test /sitemap.xml renders correctly
- Test /robots.txt rules are correct
- Test dynamic routes /listing/[id] with valid listing IDs
- Validate structured data with Google Rich Results Test
- Test OpenGraph preview with opengraph.xyz

### Existing Tests

The project includes integration and security tests in `tests/` directory:
- `tests/auth-otp-security.test.ts`
- `tests/double-booking.integration.test.ts`
- `tests/firestore-rules.integration.test.ts`
- `tests/media-id-security.test.ts`
- `tests/payments-ledger.test.ts`
- `tests/production-readiness.test.ts`
- `tests/requirements-spotchecks.test.ts`

These tests are unaffected by UI/SEO changes as we're not modifying business logic, API routes, or domain logic.

### What Was Verified

**Current State Findings:**
1. ✅ Next.js 15 App Router already in use
2. ✅ Tailwind CSS v4 configured with custom fonts
3. ✅ Framer Motion (motion/react) already integrated
4. ✅ Existing hero section in MarketplaceView with hero image
5. ✅ Category cards section already exists (needs enhancement)
6. ✅ Trust signals section partially exists (needs new component)
7. ✅ Dynamic imports for heavy components already implemented
8. ✅ Sitemap and robots.txt basic implementation exists
9. ✅ Metadata in layout.tsx is well-structured
10. ✅ Image optimization config in next.config.ts exists
11. ✅ Security headers properly configured
12. ✅ Accessibility attributes already present in many components
13. ✅ Public listings API available at /api/listings/public
14. ✅ Existing color palette: bg-[#F8F7F4], text-[#111318], accent-[#D4A259]
15. ✅ Font stack: Plus Jakarta Sans (display), DM Sans (sans), JetBrains Mono (mono)

**Repository Layer (Not Modified):**
- `lib/repositories/*` - All repository files untouched
- `lib/domain/*` - Business logic preserved
- `app/api/*` - All API routes untouched
- `lib/firebase/*` - Firebase client configuration unchanged
- `lib/adapters/*` - Payment, OTP, WhatsApp adapters preserved

**Responsive Breakpoints (Existing):**
- Mobile: 375px (sm: 640px in Tailwind)
- Tablet: 768px (md:)
- Desktop: 1024px (lg:)
- Large Desktop: 1440px

---

## Implementation Notes

1. **Preservation of Existing Functionality:**
   - All API routes, domain logic, and database interactions remain unchanged
   - Existing MarketplaceView structure is enhanced, not replaced
   - All existing animations and transitions are preserved
   - Firebase authentication flow untouched
   - Booking, payment, and escrow logic unchanged

2. **Design Consistency:**
   - Cocos Keeling Islands inspiration adapted to Shortlet Connect brand
   - Existing color palette maintained throughout
   - Font hierarchy preserved (Plus Jakarta Sans for headings, DM Sans for body)
   - Existing spacing and rhythm maintained

3. **Performance Targets:**
   - Lighthouse Performance: 90+ (currently targeting with optimizations)
   - LCP < 2.5s (hero image optimization + priority loading)
   - FID < 100ms (dynamic imports already in place)
   - CLS < 0.1 (explicit dimensions on all images)
   - TTI < 3.8s (code splitting and lazy loading)

4. **SEO Strategy:**
   - Dynamic per-listing pages for search engine crawlability
   - Rich structured data (Product, LocalBusiness, Breadcrumb schemas)
   - Comprehensive sitemap with all approved listings
   - Long-tail keyword targeting for Lagos areas
   - Geo-targeting meta tags for Nigerian market

5. **Accessibility Compliance:**
   - WCAG AA color contrast (existing palette already compliant)
   - Keyboard navigation throughout
   - Proper ARIA labels and semantic HTML
   - Skip-to-content link for screen readers
   - Focus states visible on all interactive elements

6. **Browser Compatibility:**
   - Target: Chrome, Safari, Firefox, Edge (last 2 versions)
   - Framer Motion works across all targets
   - Next.js Image component provides automatic format optimization (WebP with fallbacks)
   - CSS Grid and Flexbox (well-supported)

7. **Testing Strategy:**
   - Build verification after each step (`npm run build`)
   - Visual testing at multiple breakpoints (375px, 768px, 1024px, 1440px)
   - Lighthouse audits for performance and accessibility
   - SEO validation with Google Rich Results Test
   - Manual testing of all interactive elements
   - Keyboard navigation testing

---

## Success Criteria

Upon completion, the following should be verified:

✅ **UI Enhancement:**
- Immersive full-screen hero with compelling copy
- Interactive category cards with hover effects and dynamic counts
- Testimonials carousel with smooth transitions
- Trust signals section with clear value propositions
- Consistent skeleton loading states across all views
- All images optimized with Next.js Image component
- Full keyboard navigation and accessibility

✅ **SEO Infrastructure:**
- Dynamic listing pages with unique meta tags and OpenGraph
- Comprehensive sitemap with 10+ listing URLs and policy pages
- Updated robots.txt with proper allow/disallow rules
- Structured data schemas passing Google Rich Results Test
- Enhanced metadata with long-tail keywords and geo-targeting
- Performance optimizations meeting Core Web Vitals targets

✅ **Content & Copy:**
- Hero copy matches requirements verbatim
- Category subtitles compelling and accurate
- Trust signals clear and benefit-focused
- All existing functionality preserved

✅ **Technical Verification:**
- `npm run build` completes without errors
- Lighthouse scores: Performance 90+, Accessibility 95+, SEO 100
- Core Web Vitals: LCP < 2.5s, FID < 100ms, CLS < 0.1
- All meta tags present in page source
- All structured data valid
- Responsive design works at all breakpoints

---

## End of Plan
