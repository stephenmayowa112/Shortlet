"use client";

import React from "react";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import type { AppView } from "@/components/Navbar";
import type { PolicySectionId } from "@/components/LegalPagesView";
import { useMarketplace } from "@/components/MarketplaceProvider";

interface FooterProps {
  onNavigate: (view: AppView, policySection?: PolicySectionId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { systemConfig } = useMarketplace();
  const digits = systemConfig.officialWhatsAppNumber.replace(/\D/g, "") || "2348090001234";
  const officialWaUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hello Shortlet Connect, I would like to enquire about a verified apartment, car, or boat."
  )}`;

  return (
    <footer className="mt-20 border-t border-stone-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs text-stone-600">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-mark.png"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 object-contain"
            />
            <p className="font-display text-base font-bold text-[#111318]">
              Shortlet Connect
            </p>
          </div>
          <p className="max-w-md leading-relaxed">
            Verified shortlet apartments, chauffeur-driven cars, and lagoon boat charters across Lagos. See your apartment on live video before you pay, with upfront Naira pricing and no double booking.
          </p>
          <div>
            <a
              href={officialWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#D4A259]" />
              Chat Official WhatsApp Desk
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[#111318] uppercase tracking-wider text-[11px]">
            Marketplace
          </p>
          <ul className="space-y-1.5">
            <li>
              <button
                type="button"
                onClick={() => onNavigate("explore")}
                className="hover:text-[#111318] transition-colors"
              >
                Explore Verified Listings
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("saved")}
                className="hover:text-[#111318] transition-colors"
              >
                Saved Shortlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("bookings")}
                className="hover:text-[#111318] transition-colors"
              >
                My Bookings &amp; Receipts
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("portals")}
                className="hover:text-[#111318] transition-colors"
              >
                Partner &amp; Admin Portals
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <p className="font-semibold text-[#111318] uppercase tracking-wider text-[11px]">
            Policies &amp; Support
          </p>
          <ul className="space-y-1.5">
            <li>
              <button
                type="button"
                onClick={() => onNavigate("policies", "about")}
                className="hover:text-[#111318] transition-colors"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("policies", "contact")}
                className="hover:text-[#111318] transition-colors"
              >
                Contact &amp; Support
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("policies", "terms")}
                className="hover:text-[#111318] transition-colors"
              >
                Terms of Service
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("policies", "privacy")}
                className="hover:text-[#111318] transition-colors"
              >
                Privacy &amp; ID Retention Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("policies", "booking_rules")}
                className="hover:text-[#111318] transition-colors"
              >
                Booking &amp; Cancellation Rules
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-100 py-4 pb-20 md:pb-4 px-4 text-center text-[11px] text-stone-500">
        © {new Date().getFullYear()} Shortlet Connect Nigeria. All published listing media is watermarked and curated.
      </div>
    </footer>
  );
}
