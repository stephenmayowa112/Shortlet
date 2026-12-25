# FAQ System - User Guide

## ✅ Complete FAQ System Implemented

### Overview
An editable FAQ system with public display and Super Admin management dashboard.

---

## 🎯 Features

### Public FAQ Page
- **URL:** `/faq`
- **Design:** Accordion-style collapsible questions
- **Categories:** 
  - For Clients
  - For Agents / Hosts
  - General
- **Contact Section:** Email + WhatsApp buttons
- **Responsive:** Mobile and desktop optimized

### Super Admin Dashboard
- **Location:** Super Admin Portal → "FAQs" tab
- **Full CRUD Operations:**
  - ✅ Create new FAQs
  - ✅ Edit existing FAQs
  - ✅ Delete FAQs
  - ✅ Toggle active/inactive (show/hide)
  - ✅ Reorder with sort_order field

---

## 📊 Database Structure

**Table:** `faqs`

| Column | Type | Description |
|--------|------|-------------|
| faq_id | TEXT | Primary key (UUID) |
| category | TEXT | 'clients', 'agents_hosts', or 'general' |
| question | TEXT | 5-500 characters |
| answer | TEXT | 5-2000 characters |
| sort_order | INTEGER | Display order (lower first) |
| active | BOOLEAN | Visible on public page |
| created_by | TEXT | User UID (optional) |
| updated_by | TEXT | User UID (optional) |
| created_at | TIMESTAMPTZ | Created timestamp |
| updated_at | TIMESTAMPTZ | Last updated timestamp |

---

## 🗂️ Initial FAQs (Seeded Data)

### For Clients (6 FAQs)
1. How do I book?
2. When do I get the exact address?
3. Can I inspect before paying?
4. Check-in and check-out time?
5. Is caution fee refundable?
6. What if the apartment is different from pictures?

### For Agents / Hosts (6 FAQs)
1. How do I list an apartment?
2. Can I post one apartment twice?
3. How do I get paid?
4. Can I collect payment directly from clients?
5. What if my apartment becomes unavailable?
6. What can get me banned?

**Total:** 12 FAQs pre-populated

---

## 🚀 How to Use

### As a Super Admin

#### 1. Access FAQ Management
1. Log in as Super Admin
2. Navigate to Super Admin Portal
3. Click the **"FAQs"** tab

#### 2. Create New FAQ
1. Click **"Add FAQ"** button
2. Fill in the form:
   - **Category:** Select from dropdown (Clients, Agents/Hosts, General)
   - **Question:** Enter question (5-500 characters)
   - **Answer:** Enter answer (5-2000 characters)
   - **Sort Order:** Number for display order (0 = first)
   - **Status:** Active (visible) or Hidden
3. Click **"Save"**

#### 3. Edit FAQ
1. Click the **Edit** (pencil) icon on any FAQ
2. Modify fields as needed
3. Click **"Save"**
4. Click **"Cancel"** to discard changes

#### 4. Delete FAQ
1. Click the **Delete** (trash) icon
2. Confirm deletion
3. FAQ removed permanently

#### 5. Toggle Visibility
1. Click the **Eye/Eye-Off** icon
2. FAQ switches between Active (visible) and Hidden
3. Hidden FAQs don't appear on public page

#### 6. Reorder FAQs
1. Edit the FAQ
2. Change **Sort Order** value
3. Lower numbers appear first (0, 1, 2...)
4. FAQs are sorted within each category

---

## 🔧 Database Setup

### Step 1: Run Migration
1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of `supabase/migrations/20250128_add_faq_system.sql`
3. Paste and click **"Run"**

**Expected:** "Success. No rows returned" + 12 FAQs seeded

### Step 2: Verify Table
```sql
SELECT * FROM faqs ORDER BY category, sort_order;
```

**Expected:** 12 rows (6 clients, 6 agents_hosts)

### Step 3: Check Public Access
Visit: `https://www.shortlectconnect.ng/faq`

**Expected:** See all active FAQs grouped by category

---

## 🛡️ Security (Row Level Security)

### Public Access
- Anyone can **read** active FAQs (where `active = TRUE`)
- No authentication required

### Super Admin Only
- Only users with `role = 'super_admin'` can:
  - Create FAQs
  - Update FAQs
  - Delete FAQs
  - View inactive FAQs

**RLS Policies:**
```sql
-- Anyone can view active FAQs
CREATE POLICY "Anyone can view active FAQs"
  ON faqs FOR SELECT
  USING (active = TRUE);

-- Super admins can manage all FAQs
CREATE POLICY "Super admins can manage all FAQs"
  ON faqs FOR ALL
  USING (EXISTS (
    SELECT 1 FROM users 
    WHERE uid = auth.uid() 
    AND role = 'super_admin'
    AND status = 'active'
  ));
```

---

## 📝 API Endpoints

### Public API
**GET /api/faqs**
- Returns all active FAQs
- No authentication required
- Response: `{ faqs: FAQ[] }`

### Admin API (Super Admin Only)

**GET /api/admin/faqs**
- Returns all FAQs (including inactive)
- Requires: `x-admin-role: super_admin` header
- Response: `{ faqs: FAQ[] }`

**POST /api/admin/faqs**
- Create new FAQ
- Requires: `x-admin-role: super_admin` header
- Body: `{ category, question, answer, sortOrder?, active? }`
- Response: `{ faq: FAQ }`

**PUT /api/admin/faqs**
- Update FAQ
- Requires: `x-admin-role: super_admin` header
- Body: `{ faqId, category?, question?, answer?, sortOrder?, active? }`
- Response: `{ faq: FAQ }`

**DELETE /api/admin/faqs?faqId={id}**
- Delete FAQ
- Requires: `x-admin-role: super_admin` header
- Response: `{ success: true }`

---

## 🎨 UI Components

### Public Page (`app/faq/page.tsx`)
- Hero section with gradient background
- Accordion-style FAQ items
- Collapsible answers (click to expand)
- Contact section with Email + WhatsApp buttons
- Fully responsive

### Admin Component (`components/admin/FAQManagement.tsx`)
- Glassmorphism styling (matches dashboard theme)
- Grouped by category
- Inline editing
- Sort order display
- Active/inactive visual indicators
- Create/Edit forms with validation

---

## 🔄 Workflow Example

### Scenario: Add New Client FAQ

1. **Admin Action:**
   - Open Super Admin Portal → FAQs tab
   - Click "Add FAQ"
   - Select Category: "For Clients"
   - Question: "What payment methods do you accept?"
   - Answer: "We accept bank transfer and card payments via Paystack."
   - Sort Order: 7 (after existing 6 FAQs)
   - Status: Active
   - Click "Save"

2. **Result:**
   - FAQ appears immediately in Super Admin list
   - FAQ visible on public `/faq` page
   - Sorted at position 7 in "For Clients" section

3. **Later Update:**
   - Click Edit on the FAQ
   - Change answer to include mobile money
   - Click "Save"
   - Public page updates instantly

4. **Temporary Hide:**
   - Click Eye icon to toggle inactive
   - FAQ hidden from public (still visible in admin)
   - Click Eye icon again to show

---

## 📱 Mobile Experience

- Accordion collapses on mobile for better UX
- Touch-friendly expand/collapse buttons
- Responsive spacing and typography
- Contact buttons full-width on mobile
- WhatsApp integration with floating button

---

## ✅ Testing Checklist

### Public Page
- [ ] Visit `/faq` - page loads successfully
- [ ] See Client FAQs section with 6 questions
- [ ] See Agents/Hosts FAQs section with 6 questions
- [ ] Click FAQ - answer expands/collapses
- [ ] Contact section shows email and WhatsApp buttons
- [ ] Responsive on mobile

### Super Admin Dashboard
- [ ] Navigate to Super Admin Portal → FAQs tab
- [ ] See all 12 FAQs grouped by category
- [ ] Click "Add FAQ" - form appears
- [ ] Create new FAQ - saves successfully
- [ ] Edit FAQ - changes save
- [ ] Delete FAQ - removes from list
- [ ] Toggle active/inactive - icon changes
- [ ] Reorder FAQ - position updates

### API
- [ ] GET /api/faqs returns active FAQs
- [ ] GET /api/admin/faqs returns all FAQs (with auth)
- [ ] POST creates new FAQ
- [ ] PUT updates existing FAQ
- [ ] DELETE removes FAQ

---

## 🚨 Troubleshooting

### "FAQ not showing on public page"
- Check if FAQ is marked as `active = TRUE`
- Check sort_order (should be unique within category)
- Refresh page or clear cache

### "Cannot create FAQ in admin"
- Verify Super Admin role
- Check question length (5-500 chars)
- Check answer length (5-2000 chars)
- Check category is valid ('clients', 'agents_hosts', 'general')

### "Database error"
- Run migration SQL if table doesn't exist
- Check RLS policies are enabled
- Verify Supabase connection

---

## 📚 File Structure

```
├── app/
│   ├── api/
│   │   ├── faqs/route.ts              # Public FAQ API
│   │   └── admin/faqs/route.ts        # Admin CRUD API
│   └── faq/page.tsx                   # Public FAQ page
├── components/
│   └── admin/FAQManagement.tsx        # Admin management UI
├── lib/
│   └── types.ts                       # FAQ TypeScript types
└── supabase/
    └── migrations/
        └── 20250128_add_faq_system.sql  # Database migration
```

---

## 🎉 Summary

**What You Get:**
- ✅ Public FAQ page at `/faq`
- ✅ 12 pre-populated FAQs (6 clients + 6 agents)
- ✅ Super Admin editing dashboard
- ✅ Full CRUD operations
- ✅ Show/hide toggle
- ✅ Reorderable FAQs
- ✅ Responsive design
- ✅ Glassmorphism styling
- ✅ Secure RLS policies

**Next Step:** Run the migration SQL in Supabase to activate the system!
