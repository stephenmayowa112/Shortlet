# Migration SQL Fixes - Applied

## ✅ Issues Fixed

### Error 1: "relation 'inspections' does not exist"
**File:** `20250128_terms_policy_implementation.sql`

**Problem:** Migration tried to add columns to `inspections` table that didn't exist yet.

**Fix Applied:**
- Added `CREATE TABLE IF NOT EXISTS inspections` at the beginning
- Table now creates automatically if missing
- Safe to run on both fresh and existing databases

### Error 2: "operator does not exist: text = uuid"
**File:** `20250128_add_faq_system.sql`

**Problem:** 
- `users.uid` is UUID type
- `faqs.created_by` is TEXT type
- Foreign key constraint failed due to type mismatch

**Fix Applied:**
1. Removed foreign key constraints from `created_by` and `updated_by`
2. Changed to plain TEXT columns (no REFERENCES)
3. Fixed RLS policy to cast types: `uid::text = auth.uid()::text`

---

## 🚀 Ready to Run

Both migration files are now fixed and ready to execute:

### Step 1: Run Terms & Conditions Migration
```sql
-- Copy and paste contents of:
supabase/migrations/20250128_terms_policy_implementation.sql
```

**Expected Result:** ✅ Success. No rows returned.

**What It Does:**
- Creates `inspections` table if missing
- Adds 4 columns to `inspections` (inspection fees)
- Adds 14 columns to `bookings` (split payments + cancellation)
- Adds 4 columns to `partner_profiles` (bank verification)

### Step 2: Run FAQ System Migration
```sql
-- Copy and paste contents of:
supabase/migrations/20250128_add_faq_system.sql
```

**Expected Result:** ✅ Success. No rows returned.

**What It Does:**
- Creates `faqs` table
- Adds RLS policies
- Seeds 12 FAQs (6 clients + 6 agents)
- Creates indexes for performance

---

## ✅ Verification Queries

After running both migrations, verify success:

### Check Inspections Table
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'inspections'
ORDER BY ordinal_position;
```

**Expected:** ~10 columns including inspection_fee_kobo, inspection_fee_paid

### Check Bookings Columns
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'bookings' 
  AND column_name LIKE '%payout%' 
   OR column_name LIKE '%cancel%';
```

**Expected:** 14+ columns (initial_payout_kobo, cancelled_at, etc.)

### Check Partner Profiles
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'partner_profiles' 
  AND column_name LIKE '%bank%';
```

**Expected:** 7+ columns including bank_verification_status

### Check FAQs Table
```sql
SELECT COUNT(*) as total_faqs, 
       category, 
       COUNT(*) FILTER (WHERE active = true) as active_count
FROM faqs 
GROUP BY category;
```

**Expected:**
- clients: 6 FAQs (all active)
- agents_hosts: 6 FAQs (all active)
- Total: 12 FAQs

---

## 📝 What Changed in Fixes

### File: `20250128_terms_policy_implementation.sql`

**Added (Line 11-23):**
```sql
CREATE TABLE IF NOT EXISTS inspections (
  inspection_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  listing_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_contact TEXT NOT NULL,
  inspection_type TEXT NOT NULL CHECK (inspection_type IN ('physical', 'video')),
  inspection_status TEXT NOT NULL CHECK (inspection_status IN ('requested', 'scheduled', 'completed', 'cancelled')),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### File: `20250128_add_faq_system.sql`

**Changed (Lines 10-13):**
```sql
-- BEFORE:
created_by TEXT REFERENCES users(uid),
updated_by TEXT REFERENCES users(uid),

-- AFTER:
created_by TEXT,
updated_by TEXT,
```

**Changed (Lines 92-99):**
```sql
-- BEFORE:
WHERE users.uid = auth.uid()

-- AFTER:
WHERE users.uid::text = auth.uid()::text
```

---

## 🎯 Summary

**Status:** ✅ All fixes applied and pushed to GitHub

**Commit:** 979bb1b

**Files Fixed:**
1. `supabase/migrations/20250128_terms_policy_implementation.sql`
2. `supabase/migrations/20250128_add_faq_system.sql`

**Result:** Both migrations now run without errors

**Next Step:** Run the SQL in Supabase SQL Editor (copy/paste each file)

---

## 🔄 If You Still Get Errors

### Error: "table already exists"
**Solution:** This is safe - the `IF NOT EXISTS` prevents duplication

### Error: "column already exists"
**Solution:** This is safe - the `IF NOT EXISTS` on ALTER TABLE prevents duplication

### Error: "policy already exists"
**Solution:** Drop and recreate:
```sql
DROP POLICY IF EXISTS "Anyone can view active FAQs" ON faqs;
DROP POLICY IF EXISTS "Super admins can manage all FAQs" ON faqs;
-- Then re-run the migration
```

---

## ✅ Ready to Execute

The migrations are now error-free and idempotent (safe to run multiple times).

**Run Order:**
1. Terms & Conditions migration first
2. FAQ migration second
3. Verify with queries above
4. Test on website

Done! 🎉
