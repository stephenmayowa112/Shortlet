import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentLayout, type LegalTocItem } from "@/components/LegalDocumentLayout";

export const metadata: Metadata = {
  title: "Terms and Conditions — Shortlet Connect",
  description:
    "Official terms and conditions for bookings, payments, inspections, partner verification, cancellations, and platform usage on Shortlet Connect Nigeria.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms and Conditions — Shortlet Connect",
    description:
      "Complete terms and conditions for using Shortlet Connect booking platform in Nigeria.",
    url: "/terms",
  },
};

const TOC: LegalTocItem[] = [
  { id: "overview", label: "01. Booking" },
  { id: "accounts", label: "02. Inspection" },
  { id: "listings", label: "03. Payment and Wallet Hold" },
  { id: "bookings", label: "04. Cancellation and Refund" },
  { id: "checkin-escrow", label: "05. Partner Verification" },
  { id: "cancellations", label: "06. Listings and Duplicate Properties" },
  { id: "disputes", label: "07. Agent Markup and Client Protection" },
  { id: "reviews", label: "08. Availability and Double Booking" },
  { id: "liability", label: "09. Caution Deposit and Damage" },
  { id: "changes", label: "10. Bypass and Fraud" },
];

export default function TermsOfServicePage() {
  return (
    <LegalDocumentLayout
      current="terms"
      eyebrow="Legal Documentation"
      title="Terms and Conditions"
      subtitle="Official terms governing bookings, payments, inspections, partner verification, cancellations, and platform usage on Shortlet Connect."
      effectiveDate="January 15, 2025"
      toc={TOC}
    >
      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          01. Booking
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Clients may book directly on the Website</li>
          <li>A booking is confirmed only after payment is received into the wallet and the host/agent confirms availability</li>
          <li>Clients must provide their correct name, phone number, check-in date, and check-out date</li>
        </ul>
      </section>

      <section id="accounts" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          02. Inspection
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Clients may request a free physical inspection before payment, subject to host availability and a genuine booking date</li>
          <li>Clients will have to pay ₦5,000 for a live video inspection</li>
          <li>During inspection, clients and caretakers/hosts must not exchange personal phone numbers or attempt to bypass the platform</li>
        </ul>
      </section>

      <section id="listings" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          03. Payment and Wallet Hold
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>All payments for website bookings must be made through the Shortlet Connect wallet. Cash payments outside the platform are not permitted</li>
          <li>Funds will be held in the wallet, and both the client and host will be able to see that payment is held</li>
          <li>For example, for a 5-night booking, the host will receive payment for 3 nights after check-in is confirmed, and the remaining 2 nights on day 3</li>
          <li>The platform may hold the remaining payment where there is a serious dispute</li>
        </ul>
      </section>

      <section id="bookings" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          04. Cancellation and Refund
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Cancellation 48 hours or more before check-in: full refund, minus the platform/service fee</li>
          <li>Cancellation 24 to 48 hours before check-in: 50% refund to the client and 50% to the host</li>
          <li>Cancellation less than 24 hours before check-in, or no-show: no refund</li>
          <li>If the apartment is materially not as advertised and the client reports it before check-in or immediately on arrival, the client may receive a full refund after verification</li>
        </ul>
      </section>

      <section id="checkin-escrow" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          05. Partner Verification
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Every host, owner, or agent must register as a partner, provide valid ID, a face photo, and complete video verification</li>
          <li>The bank account name must match the listing/partner name. A solo agent&apos;s bank account must bear their personal name. A company listing&apos;s bank account must bear the company name</li>
          <li>Partners must declare whether they are the owner or an authorized agent</li>
          <li>Unverified partners cannot list an apartment</li>
        </ul>
      </section>

      <section id="cancellations" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          06. Listings and Duplicate Properties
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Verified partners may post their own apartments and set their price/markup</li>
          <li>One apartment may have only one listing. The system may flag duplicate listings based on photos and the appearance of the apartment</li>
          <li>Flagged listings will be reviewed by admin and will not be deleted automatically</li>
          <li>Partners must not post fake photos, incorrect prices, or apartments they are not authorized to list</li>
        </ul>
      </section>

      <section id="disputes" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          07. Agent Markup and Client Protection
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Verified agents may download listing photos/videos and send them privately to their clients</li>
          <li>Any agent markup is an agreement between the agent and their client</li>
          <li>Agents and clients must not bypass the agent or the platform after an introduction has been made</li>
        </ul>
      </section>

      <section id="reviews" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          08. Availability and Double Booking
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Partners must update their calendar and block unavailable dates</li>
          <li>Once a booking is paid and confirmed, those dates will be blocked automatically</li>
          <li>A partner who causes a double booking may lose verified status and bear the cost of any refund</li>
        </ul>
      </section>

      <section id="liability" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          09. Caution Deposit and Damage
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Some apartments may require a refundable caution deposit</li>
          <li>The deposit will be refunded after checkout if there is no damage, missing item, or extra cleaning required</li>
          <li>The cost of any damage may be deducted from the caution deposit, with evidence provided</li>
        </ul>
      </section>

      <section id="changes" className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          10. Bypass and Fraud
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Any host, agent, or client who attempts to bypass the platform after an introduction, shares contact details to avoid platform fees, posts a fake listing, or collects money outside the wallet may be suspended or permanently banned</li>
          <li>Shortlet Connect may hold payment during a fraud or dispute investigation</li>
        </ul>
      </section>

      <section className="scroll-mt-24 space-y-3 pt-8 border-t border-stone-100">
        <h2 className="font-display text-xl font-semibold text-[#111318]">
          11. Check-In and House Rules
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>Clients must follow the house rules, party/get-together rules, guest limit, and checkout time stated on the listing</li>
          <li>Apartments for parties must be booked for party use. A normal stay must not be turned into a party without approval</li>
        </ul>
      </section>
    </LegalDocumentLayout>
  );
}
