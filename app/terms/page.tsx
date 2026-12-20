import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentLayout, type LegalTocItem } from "@/components/LegalDocumentLayout";

export const metadata: Metadata = {
  title: "Terms of Service — Shortlet Connect",
  description:
    "Terms governing guest bookings, live video inspections, partner verification, payouts, cancellations, and dispute resolution on Shortlet Connect Nigeria.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Service — Shortlet Connect",
    description:
      "Rules for verified shortlet apartments, chauffeur-driven cars, and lagoon boat charters booked through Shortlet Connect Nigeria.",
    url: "/terms",
  },
};

const TOC: LegalTocItem[] = [
  { id: "overview", label: "01. Marketplace Role & Acceptance" },
  { id: "accounts", label: "02. Accounts & Partner Verification" },
  { id: "listings", label: "03. Listings, Media & Ownership Claims" },
  { id: "bookings", label: "04. Bookings, Fees & Payments" },
  { id: "checkin-escrow", label: "05. Check-In, 6-Hour Window & Payout Hold" },
  { id: "cancellations", label: "06. Cancellations, Refunds & Caution Deposit" },
  { id: "disputes", label: "07. Disputes, Violations & Appeals" },
  { id: "reviews", label: "08. Reviews & Acceptable Use" },
  { id: "liability", label: "09. Liability & Governing Law" },
  { id: "changes", label: "10. Updates & Contact" },
];

export default function TermsOfServicePage() {
  return (
    <LegalDocumentLayout
      current="terms"
      eyebrow="Legal Documentation"
      title="Terms of Service"
      subtitle="The rules that govern bookings, partner listings, payment holding, live video inspections, and dispute resolution on Shortlet Connect."
      effectiveDate="December 20, 2026"
      toc={TOC}
    >
      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          01. Marketplace Role &amp; Acceptance
        </h2>
        <p>
          By browsing, saving listings, registering as a partner, or placing a booking on Shortlet Connect, you agree to these Terms of Service and our{" "}
          <Link href="/privacy" className="text-[#9A6B32] font-medium hover:underline">
            Privacy Policy
          </Link>
          . If you do not agree, please do not use the platform.
        </p>
        <p>
          Shortlet Connect operates a curated, admin-managed booking marketplace connecting guests with verified shortlet apartments, chauffeur-driven vehicles, and lagoon boat charters in Nigeria. Every listing is manually reviewed before publication, and guest enquiries are coordinated through our official support desk to prevent unverified off-platform redirection.
        </p>
      </section>

      <section id="accounts" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          02. Accounts, Roles &amp; Partner Verification
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Guest Accounts:</strong> Guests may browse publicly and save listings locally without registering. Booking confirmation and saved-list synchronization require accurate contact details verified by one-time passcode (OTP).
          </li>
          <li>
            <strong>Partner Onboarding:</strong> Agents, managers, and property owners must provide truthful identity details and valid Nigerian government-issued identification (NIN slip, international passport, driver&apos;s licence, or PVC) for manual verification before publishing inventory.
          </li>
          <li>
            <strong>Compulsory Payout Bank Details:</strong> Valid Nigerian bank account details (bank name, 10-digit NUBAN account number, and verified account holder name) are compulsory during partner registration so approved earnings can be settled accurately.
          </li>
          <li>
            <strong>Account Security:</strong> You are responsible for maintaining the confidentiality of your login credentials and for activity conducted through your account.
          </li>
        </ul>
      </section>

      <section id="listings" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          03. Listings, Watermarked Media &amp; Ownership Claims
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Manual Approval Required:</strong> Listings appear publicly only after review and approval by Shortlet Connect administrators. Amenities (such as private pools, PS5 consoles, smoking policies, or gathering limits) reflect partner declarations checked during onboarding.
          </li>
          <li>
            <strong>Live Video Inspections:</strong> Guests may request an admin-hosted live video walkthrough before paying so they can verify the property&apos;s current condition in real time.
          </li>
          <li>
            <strong>Media Attribution &amp; Watermarking:</strong> By uploading photographs or videos, partners grant Shortlet Connect a license to store original files privately and display permanently watermarked versions carrying Shortlet Connect and partner attribution across the marketplace.
          </li>
          <li>
            <strong>Agent Protection &amp; Ownership Claims:</strong> Partners submitting listings do not have to disclose exact building numbers or manager phone numbers on public pages. Verified property owners who believe a listing was submitted without authorization may file an ownership claim with supporting proof for administrative review.
          </li>
        </ul>
      </section>

      <section id="bookings" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          04. Bookings, Service Charges &amp; Verified Payments
        </h2>
        <p>
          A reservation is confirmed only after payment is verified through Paystack. Leaving or returning from a checkout screen without verified payment confirmation does not lock dates or confirm a booking.
        </p>
        <div className="bg-[#F8F7F4] border border-stone-200 rounded-xl p-5 space-y-2 text-sm">
          <p className="font-display font-semibold text-[#111318]">
            Standard Upfront Service Charge Schedule (NGN)
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-stone-700">
            <li>
              <strong>Shortlet Apartments:</strong> <span className="font-mono tabular-nums">₦30,000</span> per booked night.
            </li>
            <li>
              <strong>Executive Cars:</strong> <span className="font-mono tabular-nums">₦30,000</span> per chargeable day (12-hour and 24-hour rentals each count as 1 unit).
            </li>
            <li>
              <strong>Boats &amp; Yachts:</strong> <span className="font-mono tabular-nums">₦30,000</span> per 2-hour block, rounded up (for example, 3 or 4 hours = <span className="font-mono tabular-nums">₦60,000</span>; 5 hours = <span className="font-mono tabular-nums">₦90,000</span>).
            </li>
          </ul>
          <p className="text-xs text-stone-500 pt-1">
            Exact rental principal, service charges, and any refundable caution deposit are itemized in Nigerian Naira before checkout.
          </p>
        </div>
        <p>
          Confirmed dates are locked across the platform to prevent double booking. Exact property addresses and check-in contacts are shared only after payment confirmation.
        </p>
      </section>

      <section id="checkin-escrow" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          05. Automatic Check-In, 6-Hour Issue Window &amp; Payout Holding
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Pending Balance Holding:</strong> Verified booking funds for partner earnings appear as <strong>Pending</strong> in the partner virtual wallet and are held until release conditions are satisfied. Pending balances are not immediately withdrawable.
          </li>
          <li>
            <strong>Automatic Check-In at 2:00 PM WAT:</strong> Scheduled apartment check-ins are automatically recorded at 2:00 PM West Africa Time (WAT) on the booking arrival date unless flagged beforehand by the guest or support team.
          </li>
          <li>
            <strong>Six-Hour Issue-Reporting Window:</strong> Following check-in, guests have a <strong>6-hour window</strong> (until 8:00 PM WAT for standard 2:00 PM check-ins) to report access denial, cleanliness issues, safety concerns, or major amenity mismatches through our support desk.
          </li>
          <li>
            <strong>Controlled Payout Release:</strong> If an issue or dispute is opened within the 6-hour window, the booking balance remains held pending administrative review. If no issue is reported and verification checks pass, the balance becomes eligible for controlled payout to the partner&apos;s verified bank account.
          </li>
        </ul>
      </section>

      <section id="cancellations" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          06. Cancellations, Refunds &amp; Caution Deposits
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Guest Cancellations &amp; Rescheduling:</strong> All check-in schedules are tracked in West Africa Time (WAT). Guests should contact our Official WhatsApp Desk at least <strong>48 hours</strong> before scheduled check-in to request cancellation or date changes.
          </li>
          <li>
            <strong>Refundable Caution Deposits:</strong> Where required by a listing, caution deposits are held strictly as a refundable security deposit and returned after checkout inspection, less any documented and approved damage deductions.
          </li>
          <li>
            <strong>Late Payment Review:</strong> If a bank transfer or payment settles after a temporary date hold has expired and the dates are no longer available, the payment enters manual review for refund or rebooking assistance.
          </li>
        </ul>
      </section>

      <section id="disputes" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          07. Disputes, Partner Violations &amp; Appeals
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Fair Investigation:</strong> Both guests and partners may submit timestamped evidence (photos, videos, receipts, or statements) for review by Shortlet Connect&apos;s investigation team.
          </li>
          <li>
            <strong>Partner Standards &amp; Consequences:</strong> Double-booking breaches, fake listings, misrepresentation, no-shows, harassment, or payment fraud may result in warnings, listing removal, temporary suspension (14, 30, or 90 days), permanent removal from the platform, or referral to relevant authorities where required by law.
          </li>
          <li>
            <strong>Right to Appeal:</strong> Partners may appeal a violation decision with supporting evidence through the Partner Portal for review by a Super Admin.
          </li>
        </ul>
      </section>

      <section id="reviews" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          08. Verified Reviews &amp; Acceptable Use
        </h2>
        <p>
          Reviews are reserved for completed verified apartment stays. Honest constructive or negative feedback is preserved; reviews are removed only for documented spam, harassment, unlawful content, or policy violations.
        </p>
        <p>
          You may not use Shortlet Connect to circumvent platform booking controls, scrape or redistribute watermarked media without consent, impersonate another user or partner, or engage in fraudulent payment activity.
        </p>
      </section>

      <section id="liability" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          09. Limitation of Liability &amp; Governing Law
        </h2>
        <p>
          While Shortlet Connect vets listings, coordinates live inspections, and holds payouts during verification windows, individual properties, vehicles, and vessels are operated by independent partners. To the fullest extent permitted by law, Shortlet Connect&apos;s aggregate liability arising from any booking is limited to the fees paid through the platform for that booking.
        </p>
        <p>
          These Terms are governed by the laws of the <strong>Federal Republic of Nigeria</strong>, and any unresolved dispute shall be subject to the competent courts in Lagos State, Nigeria.
        </p>
      </section>

      <section id="changes" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          10. Updates to These Terms
        </h2>
        <p>
          We may update these Terms as features, payment workflows, or regulatory requirements evolve. Material changes will be reflected by updating the effective date at the top of this page. Continued use of Shortlet Connect after an update constitutes acceptance of the revised Terms.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
