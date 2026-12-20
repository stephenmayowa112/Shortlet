# Shortlet Connect V1 — Production & Market Launch Checklist

Use this runbook to take Shortlet Connect V1 from staging/preview to live Nigerian market operations safely.

---

## 1. Choose & Provision Persistent Production Database (Required Before Live Money)

Because the AI Studio preview Firebase project (`gen-lang-client-0828454544`) is a Google-hosted Starter Tier project without live cloud `firebase-admin` IAM writes, complete **one** of these two paths before accepting real bookings:

- **Option A (Recommended): Supabase / Managed PostgreSQL**
  - Provision PostgreSQL (e.g., Supabase Pro with PITR backups).
  - Run `docs/schema.sql` in the Supabase SQL Editor to provision the tables, `EXCLUDE USING gist` overlap constraint, integer-kobo `CHECK` constraints, append-only `ledger_entries` & `audit_logs` triggers, RLS policies, and repository RPC functions.
  - Set `NEXT_PUBLIC_SUPABASE_URL` and the server-only `SUPABASE_SERVICE_ROLE_KEY` in production secrets. Never expose the service-role key to client code.
  - Set `MFA_ENCRYPTION_KEY` to a separate 32-byte random key (64 hex characters) for encrypted persisted TOTP secrets.
- **Option B: Upgraded User-Owned Firebase / GCP Project**
  - Upgrade ("grow out") the GCP project, wire `firebase-admin` behind `lib/repositories/`, and deploy the verified local `firestore.rules` (`firebase deploy --only firestore:rules`).

---

## 2. Generate & Set Production Secrets

Generate fresh cryptographic secrets (never reuse dev values):

```bash
openssl rand -hex 32  # -> SESSION_SECRET
openssl rand -hex 32  # -> RECONCILIATION_CRON_SECRET (and CRON_SECRET on Vercel)
openssl rand -hex 32  # -> ID_DOC_ENCRYPTION_KEY
```

Configure in your hosting platform's secret store (Vercel / Cloud Run / Railway):
- `NODE_ENV=production`
- `APP_URL=https://shortletconnect.ng` (or your Vercel production domain; Vercel auto-populates `VERCEL_PROJECT_PRODUCTION_URL`)
- `NEXT_PUBLIC_ENABLE_DEMO_SEED=false`
- `NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER=<your official E.164 digits without +>`
- `PAYSTACK_SECRET_KEY=sk_live_...` and `PAYSTACK_MODE=live`
- `TERMII_API_KEY=...` and `TERMII_SENDER_ID=ShortletCon`
- `RESEND_API_KEY=...` and `RESEND_FROM_EMAIL="Shortlet Connect <no-reply@shortletconnect.ng>"`
- `WHATSAPP_CLOUD_ACCESS_TOKEN=...`, `WHATSAPP_PHONE_NUMBER_ID=...`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN=...`, `WHATSAPP_APP_SECRET=...`
- `VIDEO_WATERMARK_ENABLED=false` (photo watermarking is live; video burn-in deferred to V2)
- `NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY=...` (server-side secret; never expose to browser code)
- `GOOGLE_CLIENT_ID=...`, `GOOGLE_CLIENT_SECRET=...`, and `GOOGLE_REDIRECT_URI=https://shortletconnect.ng/api/auth/google/callback`

### Direct Google sign-in

1. In Google Cloud Console, configure the OAuth consent screen and create an OAuth 2.0 Client ID of type **Web application**.
2. Add the exact callback URL configured in `GOOGLE_REDIRECT_URI` to **Authorized redirect URIs**. For local development, use `http://localhost:3000/api/auth/google/callback`; add the production URL separately.
3. Store the client ID and client secret as server-side environment variables. Never prefix the secret with `NEXT_PUBLIC_` or commit real credentials.
4. Google sign-in creates new accounts with the `customer` role. Provision staff and partner roles in the `users` table before sign-in; the Google email alone never grants a privileged role. Existing accounts are linked by email only when Google is authoritative for that email (Gmail or a verified Google Workspace domain).
5. Super Admin accounts must already have an enrolled TOTP secret; Google sign-in does not bypass the existing MFA requirement.

---

## 3. Configure External Webhooks & Scheduled Jobs

1. **Paystack Dashboard**:
   - Set **Webhook URL** to `https://shortletconnect.ng/api/paystack/webhook`.
   - Set **Callback URL** to `https://shortletconnect.ng/api/paystack/callback` (note: redirects never confirm bookings; only signed server webhooks do).
2. **Meta WhatsApp Business Cloud API**:
   - Set **Callback URL** to `https://shortletconnect.ng/api/whatsapp/webhook` with your `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and subscribe to `messages`.
3. **Scheduled Daily Cron Jobs** (`vercel.json` is pre-configured for Vercel Cron with `CRON_SECRET`; for Cloud Scheduler / external cron use `RECONCILIATION_CRON_SECRET`):
   - **Daily Payment Reconciliation (01:00 WAT / 00:00 UTC)**: `/api/reconciliation/daily`
   - **Daily Identity Document Retention Purge (02:00 WAT / 01:00 UTC)**: `/api/identity-docs/purge`

---

## 4. Private Cloud Object Storage (Multi-Instance Production)

For horizontal scaling across multiple containers/regions, point `lib/adapters/identity-doc-storage.ts` and `private_media/` originals to a private KMS-encrypted GCS / Cloudflare R2 / S3 bucket so encrypted ID blobs and unwatermarked media originals never rely on ephemeral container disk.

---

## 5. Business & Legal Sign-Offs (`docs/OPEN_QUESTIONS.md`)

Before turning on live Paystack checkout, confirm:
- `OQ-01`: Paystack settlement account & legal caution-deposit custody terms.
- `OQ-03`: Final cancellation notice windows and refund tiers.
- `OQ-04`: Commercial live video inspection meeting provider.
- `OQ-07`: Approval of no-agent photo watermark text (`Listed by: Verified Owner` / `Listed by: Shortlet Connect`).

---

## 6. Post-Deploy Smoke Checks

```bash
# Public liveness probe (200 OK, no secrets)
curl -fsS https://shortletconnect.ng/api/health

# Authenticated readiness audit (confirms readyForLiveMoney: true)
curl -fsS "https://shortletconnect.ng/api/health?detailed=true" \
  -H "X-Cron-Secret: $RECONCILIATION_CRON_SECRET"

# SEO & crawler boundaries
curl -fsS https://shortletconnect.ng/robots.txt
curl -fsS https://shortletconnect.ng/sitemap.xml

# Verify security headers are active
curl -sSI https://shortletconnect.ng/ | grep -iE "strict-transport-security|content-security-policy|x-content-type-options|referrer-policy"
```
