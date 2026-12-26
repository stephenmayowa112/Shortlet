# Database Setup Guide

## Issue
Users registering with Google OAuth are being saved to memory only, not to Supabase database. This is why you only see one account in Supabase dashboard.

## Solution
Run the database migrations to create all necessary tables in Supabase.

## Steps to Fix

### Option 1: Run Migration via Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://supabase.com/dashboard
   - Select your project: **shortlet**

2. **Open SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New Query"

3. **Copy and Run the Schema**
   - Open the file: `supabase/migrations/00_init_schema.sql`
   - Copy the **entire contents** (all 730 lines)
   - Paste into the SQL Editor
   - Click **"Run"** or press `Ctrl+Enter`

4. **Verify Tables Were Created**
   - Click on "Table Editor" in the left sidebar
   - You should now see tables like:
     - `users`
     - `partner_profiles`
     - `bookings`
     - `private_listings`
     - `public_listings`
     - And many more...

5. **Check Users Table**
   - Click on the `users` table
   - You should now see all registered users appear here

### Option 2: Run via Supabase CLI

```bash
# Make sure you're in the project directory
cd C:\Users\USER\OneDrive\Desktop\shortletConnect

# Login to Supabase (if not already logged in)
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

## What This Fixes

1. **User Persistence**: All users who sign up with Google will now be saved to the `users` table in Supabase
2. **Role Management**: The user role management system will work properly
3. **Data Visibility**: You'll see all registered accounts in your Supabase dashboard
4. **Customer Dashboard**: Customers can now properly access their bookings and data

## After Running Migration

### For New Users:
- Sign up with Google → Automatically get "customer" role
- Can access customer dashboard immediately
- No admin intervention needed for regular customers

### For Partner/Admin Access:
- User signs up with Google (gets "customer" role)
- Super admin goes to Super Admin Portal → Users tab
- Super admin updates user role to "partner", "admin", etc.
- User can now access their respective portal

### Current User Roles:
- **customer** (default) - Access to customer dashboard, bookings, reviews
- **partner** - Access to Partner Portal for listing management
- **agent** - Partner agent role
- **property_owner** - Property owner role
- **property_manager** - Property manager role
- **operational_admin** - Admin operations access
- **admin** - Full admin access
- **super_admin** - Full system access

## Verification

After running the migration, test by:

1. Sign up with a new Google account
2. Check Supabase Dashboard → Table Editor → users table
3. The new user should appear immediately
4. Try accessing different dashboards based on role

## Notes

- The migration is idempotent (uses `CREATE TABLE IF NOT EXISTS`)
- Safe to run multiple times
- Existing data will not be affected
- All new users will automatically be persisted to Supabase
