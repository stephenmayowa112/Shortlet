import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentLayout, type LegalTocItem } from "@/components/LegalDocumentLayout";

export const metadata: Metadata = {
  title: "Privacy Policy — Shortlet Connect",
  description:
    "How Shortlet Connect Nigeria collects, protects, redacts, retains, and deletes personal data, identity documents, and bank payout details.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy — Shortlet Connect",
    description:
      "Privacy, data protection, address redaction, and Nigerian government ID retention practices at Shortlet Connect.",
    url: "/privacy",
  },
};

const TOC: LegalTocItem[] = [
  { id: "commitment", label: "01. Our Privacy Commitment" },
  { id: "collected", label: "02. Information We Collect" },
  { id: "usage", label: "03. How We Use Information" },
  { id: "redaction", label: "04. Address & Contact Redaction" },
  { id: "id-docs", label: "05. Nigerian ID & Bank Data Protection" },
  { id: "retention", label: "06. Retention & Deletion Schedule" },
  { id: "sharing", label: "07. Sharing & Third-Party Providers" },
  { id: "cookies", label: "08. Cookies & Local Saved Listings" },
  { id: "rights", label: "09. Your Privacy Rights" },
  { id: "security", label: "10. Security & Updates" },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentLayout
      current="privacy"
      eyebrow="Data Protection & Privacy"
      title="Privacy Policy"
      subtitle="How Shortlet Connect handles personal data, protects Nigerian identity verification documents, and keeps exact addresses private until booking confirmation."
      effectiveDate="December 20, 2026"
      toc={TOC}
    >
      <section id="commitment" className="scroll-mt-24 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          01. Our Privacy Commitment
        </h2>
        <p>
          Shortlet Connect is committed to protecting the privacy of guests, partners, and property owners in line with applicable Nigerian data protection standards, including the Nigeria Data Protection Act (NDPA). We minimize public exposure of sensitive personal and property data at every stage of the marketplace workflow.
        </p>
        <p>
          This Privacy Policy works alongside our{" "}
          <Link href="/terms" className="text-[#9A6B32] font-medium hover:underline">
            Terms of Service
          </Link>{" "}
          to explain what information we collect, why we need it, how long we keep it, and the rights you have over your data.
        </p>
      </section>

      <section id="collected" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          02. Information We Collect
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Guest Information:</strong> Name, email address, phone/WhatsApp contact, booking dates, live video inspection requests, issue reports, and completed-stay reviews.
          </li>
          <li>
            <strong>Partner &amp; Property Owner Information:</strong> Business/display name, verified email and phone number, government-issued ID documents (NIN slip, international passport, driver&apos;s licence, or PVC), listing photographs/videos, property details, and compulsory Nigerian bank account details (bank name, NUBAN account number, account name) for payouts.
          </li>
          <li>
            <strong>Payment &amp; Transaction Records:</strong> Booking references, itemized fees, caution deposit amounts, Paystack transaction references, and payout status records. Shortlet Connect does <strong>not</strong> store raw debit/credit card numbers or CVV codes.
          </li>
          <li>
            <strong>Evidence &amp; Support Messages:</strong> Photos, videos, statements, or receipts voluntarily submitted in connection with check-in issues, ownership claims, or dispute investigations.
          </li>
        </ul>
      </section>

      <section id="usage" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          03. How We Use Your Information
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>To verify partner identities, approve listings, and prevent fraud or duplicate bookings.</li>
          <li>To coordinate live video inspections, itemized quotes, check-ins, and customer support.</li>
          <li>To verify payments, manage pending wallet balances, refund caution deposits, and process controlled payouts to partner bank accounts.</li>
          <li>To investigate reported issues within the 6-hour post-check-in window, resolve disputes, and enforce platform rules.</li>
          <li>To maintain required financial, audit, and tax records and comply with lawful obligations in Nigeria.</li>
        </ul>
      </section>

      <section id="redaction" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          04. Address &amp; Contact Redaction
        </h2>
        <p>
          Public marketplace listings display only city, neighbourhood area, and safe general street labels. Exact building numbers, gate codes, property manager phone numbers, and private owner contact details are never displayed publicly and are released only to guests with a verified, confirmed booking (or internally to assigned coordinating staff).
        </p>
      </section>

      <section id="id-docs" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          05. Nigerian Identity Documents &amp; Bank Details Protection
        </h2>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Private Encrypted Storage:</strong> Partner identity documents (NIN slip, international passport, driver&apos;s licence, or PVC) are stored in private encrypted storage that is completely inaccessible to the public, guests, or other partners. Access is restricted strictly to authorized Super Admin review for identity verification.
          </li>
          <li>
            <strong>Compulsory Payout Bank Details:</strong> Partner NUBAN bank account information is stored securely, masked where displayed in routine views, and used solely to verify account ownership and execute approved payouts.
          </li>
        </ul>
      </section>

      <section id="retention" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          06. Retention &amp; Deletion Schedule
        </h2>
        <div className="bg-[#F8F7F4] border border-stone-200 rounded-xl p-5 space-y-2 text-sm">
          <p>
            <strong>Identity Verification Documents:</strong> Retained for{" "}
            <span className="font-mono font-semibold text-[#111318]">365 days</span>{" "}
            after account closure or verification completion unless a longer period is legally required for active fraud prevention or dispute resolution, after which they are securely deleted.
          </p>
          <p>
            <strong>Financial &amp; Booking Records:</strong> Transaction, ledger, payout, and audit records are retained for statutory accounting, tax, and dispute-audit periods required under Nigerian law.
          </p>
        </div>
      </section>

      <section id="sharing" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          07. Sharing &amp; Third-Party Service Providers
        </h2>
        <p>
          We do <strong>not</strong> sell your personal information. We share only the minimum data required with trusted operational partners:
        </p>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Payment Processing:</strong> Paystack processes checkout payments, payment verification, refunds, and partner bank transfers.
          </li>
          <li>
            <strong>Confirmed Booking Counterparties:</strong> Once a booking is confirmed, necessary arrival details and coordination contacts are shared between the guest, assigned admin, and verified partner.
          </li>
          <li>
            <strong>Hosting, Storage &amp; Messaging:</strong> Cloud infrastructure providers and our official WhatsApp Business support channel enable secure hosting, file storage, and customer communications.
          </li>
          <li>
            <strong>Legal Compliance:</strong> Information may be disclosed if required by Nigerian law, court order, or law enforcement in connection with fraud or safety investigations.
          </li>
        </ul>
      </section>

      <section id="cookies" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          08. Cookies &amp; Local Saved Listings
        </h2>
        <p>
          Shortlet Connect uses essential browser storage and cookies to maintain secure sessions, remember interface preferences, and store guest shortlisted listings. Guests can save listings locally without creating an account; local saves are merged into a verified customer profile only after explicit consent following OTP verification.
        </p>
      </section>

      <section id="rights" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          09. Your Privacy Rights
        </h2>
        <p>
          Subject to applicable law, you may request to:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Access a copy of the personal information we hold about you.</li>
          <li>Correct inaccurate or outdated contact, profile, or bank details.</li>
          <li>Request deletion of your account or personal data where retention is no longer legally required.</li>
          <li>Withdraw consent for optional communications or local-to-profile data merges.</li>
        </ul>
        <p>
          To exercise any of these rights, contact our team via the Official WhatsApp Desk button below so we can verify your identity and process your request securely.
        </p>
      </section>

      <section id="security" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          10. Security Safeguards, Children &amp; Policy Updates
        </h2>
        <p>
          We protect data using encrypted transport (HTTPS), role-based access controls, multi-factor authentication for administrative accounts, strict server-side verification, and private encrypted document storage. While no internet service can guarantee absolute security, we continuously monitor and harden our controls.
        </p>
        <p>
          Shortlet Connect is intended for adults aged 18 and above and does not knowingly collect personal data from children. If we update this Privacy Policy, the new effective date will appear at the top of this page.
        </p>
      </section>
    </LegalDocumentLayout>
  );
}
