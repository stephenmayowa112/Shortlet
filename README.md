# Shortlet Connect

**Verified marketplace for short-term rentals in Lagos, Nigeria**

Shortlet Connect is a trust-first platform connecting guests with verified property owners, car rentals, and boat charters. Built with escrow protection, mandatory KYC, and comprehensive dispute resolution.

🌐 **Live:** [https://shortletconnect.ng](https://shortletconnect.ng)

---

## Features

### For Guests
- **Verified Listings**: All properties, cars, and boats undergo KYC verification
- **Escrow Protection**: Payments held until check-in confirmation
- **Dispute Resolution**: Built-in mediation and compensation framework
- **Secure Payments**: Paystack integration with Nigerian payment methods
- **WhatsApp Support**: Direct communication with verified agents

### For Property Owners & Agents
- **Partner Dashboard**: Manage listings, bookings, and payouts
- **Automated Check-in**: 2:00 PM WAT smart check-in system
- **Payout Management**: Transparent escrow release after dispute-free window
- **Violation Tracking**: Clear consequences for policy breaches
- **Multi-category Support**: Apartments, cars, and boats

### For Admins
- **SuperAdmin Portal**: KYC approvals, dispute resolution, compensation management
- **Financial Ledger**: Separated accounting for all transactions
- **Audit Trail**: Immutable logs for governance and compliance
- **Partner Violations**: Track and enforce platform policies
- **Real-time Monitoring**: Dashboard for bookings, payments, and disputes

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Animations**: Framer Motion
- **Database**: Supabase (PostgreSQL)
- **Auth**: Custom Google OAuth + HMAC session cookies
- **Payments**: Paystack (NGN)
- **Email**: Resend
- **SMS**: Termii
- **Deployment**: Vercel

---

## Getting Started

### Prerequisites

- Node.js 20+ or Bun 1.4+
- PostgreSQL database (Supabase recommended)
- Paystack account (Nigeria)
- Google Cloud Console project (OAuth)
- Resend account (email notifications)

### Environment Variables

Create `.env.local` in the project root:

```env
# App Configuration
APP_URL="https://your-domain.com"
NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER="234XXXXXXXXXX"
NEXT_PUBLIC_ENABLE_DEMO_SEED="false"

# Paystack (Payments)
PAYSTACK_SECRET_KEY="sk_live_xxx"
PAYSTACK_PUBLIC_KEY="pk_live_xxx"
PAYSTACK_MODE="live"

# Security & Sessions
RECONCILIATION_CRON_SECRET="your-cron-secret"
CRON_SECRET="your-cron-secret"
SESSION_SECRET="your-32-byte-hex-session-secret"
ID_DOC_ENCRYPTION_KEY="your-32-byte-hex-encryption-key"
MFA_ENCRYPTION_KEY="your-32-byte-hex-mfa-key"

# Google OAuth
GOOGLE_CLIENT_ID="xxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="xxx"

# Email (Resend)
RESEND_API_KEY="re_xxx"
RESEND_FROM_EMAIL="Shortlet Connect <noreply@your-domain.com>"

# SMS (Termii - Nigeria)
TERMII_API_KEY="your-termii-api-key"
TERMII_SENDER_ID="YourSenderID"

# Database (Supabase)
DATABASE_URL="postgresql://xxx"
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="xxx"

# Feature Flags
VIDEO_WATERMARK_ENABLED="false"
```

### Installation

```bash
# Install dependencies
npm install
# or
bun install

# Run database migrations
npx supabase db push

# Start development server
npm run dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Database Setup

### Supabase Migration

1. Create a Supabase project
2. Run migrations in order:
   - `supabase/migrations/20240101_protection_systems.sql`

3. Configure Row Level Security (RLS) policies:
   - Super Admin: Full access to all tables
   - Partners: View their own violations, compensation, disputes
   - Guests: View their own bookings and disputes

### Tables

**Core Tables:**
- `bookings` - Rental bookings with escrow status
- `listings` - Properties, cars, and boats
- `partner_profiles` - KYC-verified owners and agents
- `ledger_entries` - Financial transactions (append-only)
- `audit_logs` - Governance trail (immutable)

**Protection Systems:**
- `partner_violations` - Policy breaches and consequences
- `compensation_records` - Guest/agent compensation claims
- `dispute_records` - Mediation and resolution cases
- `dispute_evidence` - Supporting files for disputes

---

## Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project to Vercel
3. Add all environment variables in Vercel dashboard
4. Set up custom domain: `shortletconnect.ng`
5. Configure cron jobs (if on paid plan):
   ```json
   {
     "crons": [
       {
         "path": "/api/reconciliation/daily",
         "schedule": "0 14 * * *"
       }
     ]
   }
   ```

### Domain Configuration

**DNS Records:**
```
A     @       76.76.21.21 (Vercel)
CNAME www     cname.vercel-dns.com
```

**Google OAuth:**
- Authorized JavaScript origins: `https://shortletconnect.ng`
- Authorized redirect URIs: `https://shortletconnect.ng/api/auth/callback/google`

**Paystack Webhooks:**
- Webhook URL: `https://shortletconnect.ng/api/paystack/webhook`
- Events: `charge.success`, `transfer.success`, `transfer.failed`

---

## Project Structure

```
shortletconnect/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes
│   │   ├── admin/            # Admin endpoints (violations, compensation, disputes)
│   │   ├── auth/             # Google OAuth flow
│   │   ├── bookings/         # Booking management
│   │   ├── paystack/         # Payment webhooks
│   │   └── partners/         # Partner dashboard
│   ├── listing/[id]/         # Dynamic listing pages
│   └── page.tsx              # Homepage
├── components/               # React components
│   ├── admin/                # Admin panels (Violations, Compensation, Disputes)
│   ├── MarketplaceView.tsx   # Main marketplace UI
│   ├── SuperAdminPortal.tsx  # Admin dashboard
│   └── PartnerDashboard.tsx  # Partner management
├── lib/                      # Business logic
│   ├── domain/               # Domain logic (escrow, pricing, violations, compensation, disputes)
│   ├── repositories/         # Data access layer
│   ├── notifications/        # Email & WhatsApp templates
│   └── types.ts              # TypeScript types
├── supabase/                 # Database migrations
│   └── migrations/           # SQL migration files
└── docs/                     # Documentation
    └── LAUNCH_CHECKLIST.md   # Production deployment guide
```

---

## Security

### Authentication
- Google OAuth 2.0 with server-side verification
- HMAC-signed HttpOnly session cookies (no localStorage)
- MFA enforcement for admin accounts

### Data Protection
- AES-256-GCM encryption for identity documents
- Row Level Security (RLS) on all Supabase tables
- API rate limiting and CSRF protection
- Secure payment webhooks with signature verification

### Compliance
- KYC verification for all partners
- Identity document retention policies (365 days)
- Audit trail for all admin actions
- GDPR-compliant data handling

---

## Key Features

### Escrow System
Payments are held in Paystack merchant balance until:
1. Check-in confirmed (2:00 PM WAT)
2. 6-hour dispute-free window passes
3. Admin manually releases payout

### Partner Violations
Progressive consequences for policy breaches:
- **1st offense**: 14-day suspension
- **2nd offense**: 90-day suspension
- **3rd offense**: Permanent ban

Critical violations (fake listings, fraud) = immediate permanent ban.

### Compensation Framework
Automated compensation for:
- Double-booking incidents
- Property unavailability
- Safety violations
- Emergency relocations

Claimants can appeal rejected decisions within 7 days.

### Dispute Resolution
Three-tier resolution process:
1. **Mediation**: Platform facilitates negotiation
2. **Arbitration**: Admin makes binding decision
3. **Legal**: Escalation to courts (rare)

Escrow funds held until resolution.

---

## Support

**For Guests:**
- WhatsApp: +234-XXX-XXX-XXXX
- Email: support@shortletconnect.ng

**For Partners:**
- Dashboard support tickets
- Email: partners@shortletconnect.ng

**For Technical Issues:**
- Email: dev@shortletconnect.ng

---

## License

Proprietary - All rights reserved.

© 2024 Shortlet Connect. Built in Lagos, Nigeria.

---

## Contributing

This is a production application. External contributions are not accepted.

For internal development guidelines, see the internal wiki.
