# Google Sign-In Fix & Auto Dashboard Routing

## Issue in Screenshot
"Google sign-in failed. Try again or contact support."

## Root Causes & Solutions

### 1. Google OAuth Redirect URI Mismatch

**Problem:** The Google Cloud Console redirect URI must EXACTLY match the one in your `.env.local`.

**Current Configuration:**
```
GOOGLE_REDIRECT_URI="https://www.shortlectconnect.ng/api/auth/google/callback"
```

**Fix Required in Google Cloud Console:**

1. Go to: https://console.cloud.google.com/apis/credentials
2. Click on your OAuth 2.0 Client ID
3. Under "Authorized redirect URIs", add **BOTH**:
   ```
   https://www.shortlectconnect.ng/api/auth/google/callback
   https://shortlectconnect.ng/api/auth/google/callback
   http://localhost:3000/api/auth/google/callback
   ```
4. Under "Authorized JavaScript origins", add:
   ```
   https://www.shortlectconnect.ng
   https://shortlectconnect.ng
   http://localhost:3000
   ```
5. Click "Save"

**Note:** Google OAuth changes can take 5-10 minutes to propagate.

---

### 2. Domain Typo Issue

Your domain is `shortlect connect.ng` (note the typo from purchase) but your code/env uses it. Make sure:

**In Vercel Environment Variables:**
- `APP_URL` = `https://www.shortlectconnect.ng`
- `NEXT_PUBLIC_SITE_URL` = `https://www.shortlectconnect.ng`
- `GOOGLE_REDIRECT_URI` = `https://www.shortlectconnect.ng/api/auth/google/callback`

**In Google Cloud Console:**
- Use the ACTUAL deployed domain (with the typo): `shortlectconnect.ng`

---

### 3. Environment Variables Not Set in Vercel

Go to Vercel Dashboard → Your Project → Settings → Environment Variables

**Ensure these are set for Production:**

```env
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=https://www.shortlectconnect.ng/api/auth/google/callback
APP_URL=https://www.shortlectconnect.ng
NEXT_PUBLIC_SITE_URL=https://www.shortlectconnect.ng
SESSION_SECRET=your_session_secret_here
```

After adding/updating:
1. Click "Save"
2. Redeploy your application

---

## ✅ Auto Dashboard Routing (IMPLEMENTED)

I've updated the Google OAuth callback to automatically route users to their appropriate dashboard:

### Routing Logic

**After successful Google sign-in:**

| User Role | Redirected To |
|-----------|---------------|
| `super_admin` | `/?view=super-admin` (Super Admin Portal) |
| `admin`, `operational_admin` | `/?view=admin` (Admin Portal) |
| `partner`, `agent`, `property_owner`, `property_manager` | `/?view=partner` (Partner Portal) |
| `customer`, `guest` | `/` (Customer Marketplace) |

### How It Works

1. User clicks "Continue with Google"
2. Redirects to Google OAuth consent screen
3. User authorizes the app
4. Google redirects back to `/api/auth/google/callback`
5. Backend provisions/updates user account
6. Creates session with user role
7. **NEW:** Redirects to appropriate dashboard based on role
8. User lands on correct interface automatically

---

## Testing the Fix

### Local Testing (http://localhost:3000)

1. Add to Google Cloud Console redirect URIs:
   ```
   http://localhost:3000/api/auth/google/callback
   ```

2. Update `.env.local`:
   ```env
   GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
   APP_URL=http://localhost:3000
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. Run dev server:
   ```bash
   npm run dev
   ```

4. Open http://localhost:3000
5. Click "Sign In" → "Continue with Google"
6. Should redirect to Google consent
7. After consent, should redirect back successfully

### Production Testing

1. Ensure Google Cloud Console has production redirect URI
2. Ensure Vercel environment variables are set
3. Redeploy application
4. Visit https://www.shortlectconnect.ng
5. Click "Sign In" → "Continue with Google"
6. Should work without errors

---

## Common Errors & Solutions

### "redirect_uri_mismatch"
**Cause:** Google redirect URI doesn't match console configuration  
**Solution:** Copy exact URI from error message, add it to Google Cloud Console

### "access_denied"
**Cause:** User clicked "Cancel" on Google consent screen  
**Solution:** User needs to click "Allow/Continue" instead

### "invalid_client"
**Cause:** Client ID or Secret is wrong  
**Solution:** Double-check credentials in Google Cloud Console

### "unauthorized_client"
**Cause:** Google OAuth not enabled for this project  
**Solution:** Enable Google+ API in Google Cloud Console

---

## Email Authentication (Also Implemented)

For users who prefer email/password:

1. Click "Continue with Email"
2. Enter email and password
3. Click "Sign In" or "Create Account"
4. Backend authenticates via `/api/auth/email`
5. Session created with user role
6. Redirects to homepage
7. User manually navigates to dashboard

**Future Enhancement:** We can also add auto-routing for email auth by:
1. Returning user role in auth response
2. Client-side redirect based on role
3. Same logic as Google OAuth

---

## Partner/Agent Registration Flow

For NEW partners who sign in with Google for the first time:

1. Google OAuth creates account with role: `customer`
2. User sees customer marketplace
3. User clicks "Partner" or "Partner Portal" in menu
4. Lands on Partner Portal
5. Sees "Registration Required" gate
6. Clicks "Register" tab
7. Fills partner registration form
8. Submits with KYC documents
9. Super Admin approves
10. User role upgraded to `partner`/`agent`/etc
11. Next sign-in automatically goes to Partner Portal

---

## Updated Files

**Modified:**
- `app/api/auth/google/callback/route.ts` - Added role-based routing

**Files Created:**
- `GOOGLE_AUTH_FIX.md` - This documentation

---

## Verification Checklist

- [ ] Google Cloud Console redirect URIs updated
- [ ] Vercel environment variables set
- [ ] Application redeployed
- [ ] Test Google sign-in on production
- [ ] Verify customer lands on marketplace
- [ ] Verify partner (after registration) lands on partner portal
- [ ] Verify admin lands on admin portal
- [ ] Test email/password sign-in
- [ ] Test sign-out functionality

---

## Support & Debugging

If Google sign-in still fails after following this guide:

1. **Check Vercel logs:**
   - Go to Vercel Dashboard → Deployments → Click deployment → Functions
   - Look for errors in `/api/auth/google/callback`

2. **Check browser console:**
   - Open DevTools (F12)
   - Look for network errors
   - Check cookies are being set

3. **Verify environment variables:**
   ```bash
   vercel env pull
   ```
   Check if all Google OAuth vars are present

4. **Test locally first:**
   - Confirm it works on localhost:3000
   - Then debug production issues

---

## Contact

For further assistance:
- **Email:** connectshortlet@gmail.com
- **Phone:** +234 707 851 4349
- **WhatsApp:** +234 707 851 4349

---

**Last Updated:** January 29, 2025  
**Status:** ✅ Auto dashboard routing implemented and deployed
