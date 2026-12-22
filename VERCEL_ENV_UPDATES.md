# CRITICAL: Vercel Environment Variables Update

## ⚠️ Domain Name Clarification
**Domain:** `https://www.shortlectconnect.ng` (typo during domain purchase - cannot be changed)  
**Project Name:** Shortlet Connect (correct spelling)  
**Official Email:** connectshortlet@gmail.com

---

## Required Vercel Environment Variable Updates

### 1. Update Existing Variables
```bash
APP_URL=https://www.shortlectconnect.ng
NEXT_PUBLIC_SITE_URL=https://www.shortlectconnect.ng
RESEND_FROM_EMAIL=Shortlet Connect <connectshortlet@gmail.com>
```

### 2. Add New Multi-Auth Variables
```bash
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZndnhjamRhYWJ6aWxyYnNvdGxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NzIzMzUsImV4cCI6MjExMzI0ODMzNX0.uCY6ufC9SHm0KD8kxJjb0xEJr4dSzVW_aRzlBx4Xxjo
TERMII_API_KEY=<your_termii_api_key>
```

### 3. Enable Demo Listings (Optional)
```bash
NEXT_PUBLIC_ENABLE_DEMO_SEED=true
```
Add this if you want the 5 seed listings (SC-APT-101, SC-APT-102, SC-APT-103, SC-CAR-201, SC-BOAT-301) to show on production.

---

## Google OAuth Console Updates Required

### Update Authorized JavaScript Origins
```
https://www.shortlectconnect.ng
http://localhost:3000
```

### Update Authorized Redirect URIs
```
https://www.shortlectconnect.ng/api/auth/callback/google
http://localhost:3000/api/auth/callback/google
```

**⚠️ Note:** Previously used `https://shortletconnect.ng` - this must be changed to `https://www.shortlectconnect.ng`

---

## Supabase Configuration Required

### Authentication Providers Setup
Go to: Supabase Dashboard → Authentication → Providers

#### 1. Apple Sign In
- Enable Apple provider
- Site URL: `https://www.shortlectconnect.ng`
- Redirect URL: `https://www.shortlectconnect.ng/auth/callback`

#### 2. Facebook Login
- Enable Facebook provider  
- Site URL: `https://www.shortlectconnect.ng`
- Redirect URL: `https://www.shortlectconnect.ng/auth/callback`

#### 3. Twitter (X) Login
- Enable Twitter provider
- Site URL: `https://www.shortlectconnect.ng`
- Redirect URL: `https://www.shortlectconnect.ng/auth/callback`

---

## Termii SMS Setup (For Phone OTP)

### Get Termii API Key
1. Sign up at: https://termii.com
2. Navigate to: Dashboard → API Settings
3. Copy your API key
4. Add to Vercel: `TERMII_API_KEY=<your_api_key>`

### Approve Sender ID
Request approval for sender ID: **"ShortletCo"** (11 characters max for Nigerian SMS)

---

## Changes Committed

✅ **Commit 1:** Multi-provider authentication (email/password, phone OTP, magic link, Apple, Facebook, Twitter)
- Created 7 API routes for authentication
- Added AuthModal component with all auth methods
- Updated Navbar to use AuthModal

✅ **Commit 2:** CRITICAL domain correction to `www.shortlectconnect.ng`
- Updated 12 files across app, components, and lib
- Fixed all email templates, WhatsApp templates, and API routes
- Corrected fallback URLs in env.ts

---

## Next Steps

1. ✅ Add all environment variables to Vercel (see sections 1-3 above)
2. ✅ Update Google OAuth console with correct domain URLs
3. ✅ Configure Supabase Auth providers (Apple, Facebook, Twitter)
4. ✅ Get Termii API key and approve sender ID
5. ✅ Wait for Vercel redeployment
6. ✅ Test all authentication methods on production

---

## Multi-Auth Features Now Available

1. **Email/Password** - Supabase Auth registration & login
2. **Phone OTP** - Nigerian SMS via Termii (Termii API key required)
3. **Magic Link** - Passwordless email link
4. **Google OAuth** - Existing custom implementation
5. **Apple Sign In** - via Supabase (requires Apple Developer setup)
6. **Facebook Login** - via Supabase (requires Facebook App setup)
7. **Twitter (X)** - via Supabase (requires Twitter API v2 setup)

---

**Production URL:** https://www.shortlectconnect.ng  
**GitHub Repo:** https://github.com/stephenmayowa112/Shortlet
