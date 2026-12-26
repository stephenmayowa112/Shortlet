# Quick Fix - 3 Steps

## The Problem
✗ Users registering aren't being saved to Supabase  
✗ You only see 1 account in Supabase dashboard but have multiple registered users  
✗ Users are stored in memory only (lost on restart)  

## The Solution
Run the database migration to create all tables in Supabase.

---

## 3 Simple Steps

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Click on your **shortlet** project
3. Click **"SQL Editor"** in the left sidebar

### Step 2: Run the Migration
1. Click **"New Query"**
2. Open this file on your computer:
   ```
   C:\Users\USER\OneDrive\Desktop\shortletConnect\supabase\migrations\00_init_schema.sql
   ```
3. Copy **ALL** the content (Ctrl+A, Ctrl+C)
4. Paste into the SQL Editor
5. Click **"RUN"** (or press Ctrl+Enter)
6. Wait for "Success" message (takes ~5-10 seconds)

### Step 3: Verify It Worked
1. Click **"Table Editor"** in the left sidebar
2. You should see these tables:
   - ✓ users
   - ✓ partner_profiles
   - ✓ bookings
   - ✓ private_listings
   - ✓ public_listings
   - ✓ customer_profiles
   - ✓ payments
   - ✓ ledger_entries
   - ✓ support_issues
   - ✓ reviews
   - And more...

3. Click on **"users"** table
4. All future registered users will appear here automatically!

---

## That's It!

After this, every time someone signs up with Google:
- ✅ They're automatically saved to Supabase `users` table
- ✅ They get "customer" role by default
- ✅ They can browse and book immediately
- ✅ You can see them in Supabase Dashboard

---

## Bonus: Assign Partner Role

If someone needs to become a partner (list properties):

1. **Sign in as super admin** to your app
2. Go to **/?view=super-admin**
3. Click **"Users"** tab
4. Enter their email (e.g., roshementorshp@gmail.com)
5. Select role: **partner**
6. Click **"Update Role"**
7. Done! They can now access Partner Portal at **/?view=partner**

---

## Need Help?

- **Can't find SQL Editor?** Look in the left sidebar of Supabase Dashboard
- **Migration fails?** Make sure you copied the ENTIRE file content
- **Still only see 1 user?** The migration only affects NEW sign-ups. Old users in memory are gone unless you re-register them.
- **User can't access Partner Portal?** Make sure you updated their role to "partner" in the Users tab

---

## Alternative: Use Supabase CLI

If you prefer command line:

```bash
cd C:\Users\USER\OneDrive\Desktop\shortletConnect
supabase db push
```

That's it!
