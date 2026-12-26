# Update Official WhatsApp Number

## Current Status ✅

Your booking flow is **already correctly implemented**! 

The "Chat With Us" button uses:
- ✅ `systemConfig.officialWhatsAppNumber` (official business number)
- ❌ NOT the partner's phone number

## Current WhatsApp Number

**Default:** `2348090001234` (placeholder)

This placeholder is currently used in:
1. Environment variable: `NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER`
2. Database: `system_config` table

## How to Update to Your Real WhatsApp Number

### Option 1: Update via Environment Variable (Recommended)

1. **Open `.env.local` file**
2. **Find this line:**
   ```
   NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER="2348090001234"
   ```

3. **Replace with your actual WhatsApp Business number** (E.164 format, digits only):
   ```
   NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER="2348012345678"
   ```
   
   **Format Rules:**
   - Start with country code (234 for Nigeria)
   - Remove the + sign
   - Remove spaces, dashes, brackets
   - Just digits: `2348012345678`

4. **Restart your development server:**
   ```bash
   # Stop the server (Ctrl+C)
   # Start again
   npm run dev
   ```

5. **Done!** All "Chat With Us" buttons will now use your real number.

---

### Option 2: Update via Super Admin Dashboard

1. **Sign in as Super Admin**
2. **Go to Super Admin Portal** (`/?view=super-admin`)
3. **Click "Finance" or "Settings" tab** (look for System Configuration section)
4. **Find "Official WhatsApp Number" field**
5. **Update to your business number:** `+234 801 234 5678`
6. **Save changes**

---

## How the WhatsApp Integration Works

### In the Booking Flow:

```
Customer sees listing
       ↓
Clicks "Chat With Us" button
       ↓
Opens WhatsApp with prefilled message
       ↓
Message sent to: YOUR OFFICIAL WHATSAPP NUMBER
       ↓
NOT sent to partner's personal phone
```

### Message Format:

The prefilled message includes:
- ✅ Listing title and ID
- ✅ Category and location
- ✅ Direct link to listing
- ✅ Selected dates/duration
- ✅ Request for quote

It NEVER includes:
- ❌ Partner's phone number
- ❌ Exact property address
- ❌ Owner's personal contact
- ❌ Internal pricing splits

---

## Code Implementation

### Where It's Used:

**File:** `components/ListingDetailModal.tsx`

```typescript
const whatsappLink = useMemo(() => {
  return buildWhatsAppDeepLink({
    officialNumber: systemConfig.officialWhatsAppNumber,  // ← Official number!
    baseUrl,
    listing,
    checkIn,
    checkOut,
    durationLabel: quoteResult.durationLabel,
  });
}, [/* dependencies */]);
```

**File:** `lib/domain/whatsapp.ts`

```typescript
export function buildWhatsAppDeepLink(ctx: WhatsAppEnquiryContext) {
  const digitsOnly = ctx.officialNumber.replace(/\D/g, "") || "2348090001234";
  const url = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(prefilledMessage)}`;
  return { url, prefilledMessage, canonicalListingUrl };
}
```

---

## Verification

After updating the number, test by:

1. **Open any listing**
2. **Click "Chat With Us" button**
3. **Check the WhatsApp URL in browser:**
   ```
   https://wa.me/2348012345678?text=...
                 ^^^^^^^^^^^^^^
                 Should be YOUR number!
   ```

---

## Production Deployment

### For Vercel/Production:

1. **Go to Vercel Dashboard**
2. **Select your project**
3. **Go to Settings → Environment Variables**
4. **Add/Update:**
   ```
   NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER = 2348012345678
   ```
5. **Redeploy your app**

### For Other Platforms:

Set the environment variable in your hosting platform's dashboard or config file.

---

## Database Schema

The WhatsApp number is stored in `system_config` table:

```sql
-- Check current value
SELECT official_whatsapp_number FROM system_config WHERE config_key = 'default';

-- Update manually (if needed)
UPDATE system_config 
SET official_whatsapp_number = '2348012345678',
    updated_at = NOW()
WHERE config_key = 'default';
```

---

## Summary

✅ **Your booking flow is correct** - Already uses official number, not partner numbers  
✅ **Just update the number** - Change environment variable to your real WhatsApp Business number  
✅ **All bookings will use it** - Every "Chat With Us" button uses the same official number  
✅ **Partners never exposed** - Customer never sees partner's personal phone  

**Next Step:** Replace `2348090001234` with your actual WhatsApp Business number in `.env.local`
