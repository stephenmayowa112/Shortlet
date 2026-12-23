# Google OAuth Setup Guide

## Issue Fixed
The Google sign-in was returning a 503 error because `GOOGLE_REDIRECT_URI` was missing from environment variables.

## Local Environment (.env.local)
✅ Already configured with:
```env
GOOGLE_CLIENT_ID="your-client-id-from-google-cloud-console"
GOOGLE_CLIENT_SECRET="your-client-secret-from-google-cloud-console"
GOOGLE_REDIRECT_URI="https://www.shortlectconnect.ng/api/auth/google/callback"
```

## Production Environment (Vercel)
You need to add these 3 environment variables to your Vercel project:

1. Go to: https://vercel.com/dashboard
2. Select your **shortletConnect** project
3. Navigate to **Settings** → **Environment Variables**
4. Add the following:

| Variable Name | Value |
|--------------|-------|
| `GOOGLE_CLIENT_ID` | Your Client ID from Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Your Client Secret from Google Cloud Console |
| `GOOGLE_REDIRECT_URI` | `https://www.shortlectconnect.ng/api/auth/google/callback` |

5. After adding them, **redeploy** your application

## Google Cloud Console Setup
Verify that the redirect URI is registered in your Google Cloud Console:

1. Go to: https://console.cloud.google.com/apis/credentials
2. Click on your OAuth 2.0 Client ID
3. Under **Authorized redirect URIs**, ensure this URL is listed:
   ```
   https://www.shortlectconnect.ng/api/auth/google/callback
   ```

4. If it's not there, add it and save

## Testing the Fix
After deploying with the new environment variables:

1. Visit: https://www.shortlectconnect.ng
2. Click **Sign In** in the navigation bar
3. Click **Continue with Google**
4. You should be redirected to Google's login page
5. After authentication, you should be redirected back to the homepage as a logged-in user

## Troubleshooting

### Error: "redirect_uri_mismatch"
This means the redirect URI in Vercel doesn't match what's registered in Google Cloud Console. Double-check both match exactly.

### Error: "Google sign-in is not configured"
This means one or more of the three environment variables are missing or contain placeholder text.

### Error: "access_denied"
User cancelled the Google sign-in flow. This is expected behavior.

## Security Notes
- ⚠️ Never commit `.env.local` to git
- The `GOOGLE_CLIENT_SECRET` should be kept confidential
- In production, always use HTTPS redirect URIs
- The OAuth flow uses PKCE (Proof Key for Code Exchange) for added security
