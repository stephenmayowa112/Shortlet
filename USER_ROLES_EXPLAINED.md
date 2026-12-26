# User Roles & Dashboards Explained

## The Three Types of Users

### 1. **Customers** (Default - Most Users)
**Who they are:**
- Regular people looking to rent apartments, cars, or boats
- Browse listings, make bookings, leave reviews
- **NO admin approval needed** - They just sign up and go!

**What they can do:**
- Browse all listings
- Make bookings
- Track their bookings
- Leave reviews after completing a stay
- Save favorite listings
- Access customer dashboard at `/` (homepage)

**How they sign up:**
- Click "Sign in with Google"
- Automatically get "customer" role
- Start booking immediately

---

### 2. **Partners** (Property Owners/Agents/Managers)
**Who they are:**
- People who want to LIST properties on the platform
- Property owners, rental agents, property managers
- Want to earn money by renting out apartments/cars/boats

**What they can do:**
- Create and manage listings
- Upload property photos and details
- Manage bookings for their properties
- Respond to customer reviews
- Track earnings and payouts
- Access Partner Portal at `/?view=partner`

**How they become partners:**
1. First sign up with Google (gets "customer" role)
2. Super admin changes their role to "partner" via Super Admin Portal → Users tab
3. They can now access Partner Portal

---

### 3. **Admins** (Platform Staff)
**Who they are:**
- Your team members who manage the platform
- Approve listings, handle disputes, moderate content

**What they can do:**
- Approve/reject partner applications
- Approve/reject listings
- Handle customer support
- Manage disputes
- Access Admin Portal at `/?view=admin`

**How they become admins:**
1. Sign up with Google
2. Super admin changes their role to "operational_admin" or "admin"
3. They can now access Admin Portal

---

## The Workflow

```
NEW USER SIGNS UP
       ↓
  Gets "customer" role automatically
       ↓
       ├─→ STAYS AS CUSTOMER (99% of users)
       │   • Books listings immediately
       │   • No approval needed
       │   • Full access to customer features
       │
       └─→ WANTS TO BECOME PARTNER (1% of users)
           • Contacts support OR fills partner application
           • Super admin reviews request
           • Super admin updates role to "partner"
           • User can now create listings
```

## Why This Design?

**Most users are customers** - They just want to book a place or rent a car. They shouldn't have to wait for approval or fill out forms.

**Partners need vetting** - People listing properties need to be verified because:
- They'll handle customer money
- Need to verify property ownership
- Need bank account details for payouts
- Prevent fraud and scams

**Admins are your employees** - Only people you trust get admin access.

---

## Current Issue & Fix

### Problem:
Users registering aren't being saved to Supabase database - they're only in memory.

### Solution:
1. Run the database migration (see `DATABASE_SETUP.md`)
2. This creates the `users` table in Supabase
3. All new Google sign-ups will be automatically saved
4. You'll see all users in Supabase Dashboard

---

## For Your Use Case

Based on your screenshot showing `roshementorshp@gmail.com`:

1. **If this user is a CUSTOMER** (wants to browse/book):
   - They already have access
   - No action needed
   - They can browse and book immediately

2. **If this user is a PARTNER** (wants to list properties):
   - Sign in as super admin
   - Go to `/?view=super-admin`
   - Click "Users" tab
   - Enter email: `roshementorshp@gmail.com`
   - Change role to: `partner`
   - Click "Update Role"
   - User can now access Partner Portal

---

## Summary

✅ **Customers** = Default, no approval, most users  
✅ **Partners** = Need admin approval, list properties  
✅ **Admins** = Your team, platform management  

The system is designed so 99% of users (customers) have zero friction - they just sign up and book!
