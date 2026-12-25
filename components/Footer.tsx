"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle, Mail, Phone } from "lucide-react";
import type { AppView } from "@/components/Navbar";
import { useMarketplace } from "@/components/MarketplaceProvider";

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

const SOCIAL_LINKS: Array<{
  id: "facebook" | "instagram" | "tiktok";
  label: string;
  href: string;
  icon: React.ReactNode;
}> = [
  {
    id: "facebook",
    label: "Facebook",
    href: "",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M13.5 21v-7.5H16l.375-3H13.5V8.625c0-.868.242-1.46 1.49-1.46h1.585V4.482A21.3 21.3 0 0 0 14.266 4.35c-2.286 0-3.851 1.395-3.851 3.956V10.5H7.825v3h2.59V21h3.085Z" />
      </svg>
    ),
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "",
    icon: (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 fill-none stroke-current"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    ),
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: "",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.59c.28 0 .54.04.8.13V9.77a5.65 5.65 0 0 0-.8-.06 5.68 5.68 0 1 0 5.68 5.68V9.04a7.34 7.34 0 0 0 4.3 1.38V7.33a4.28 4.28 0 0 1-3.24-1.51Z" />
      </svg>
    ),
  },
];

export function Footer({ onNavigate }: FooterProps) {
  // Use official contact number for WhatsApp
  const whatsappNumber = "2347078514349"; // +234 707 851 4349
  const officialWaUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    "Hello Shortlet Connect, I would like to enquire about a verified apartment, car, or boat."
  )}`;

  return (
    <footer className="mt-20 bg-[#161412] text-stone-400 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-mark.png"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 object-contain"
            />
            <p className="font-display text-base font-bold text-[#F5F1EA]">
              Shortlet Connect
            </p>
          </div>
          <p className="max-w-md leading-relaxed text-stone-300/85">
            Verified shortlets, chauffeur cars, and lagoon yachts<span className="hidden sm:inline"> — live video inspection before payment and upfront Naira pricing</span>.
          </p>
          
          {/* Contact Information */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2 text-stone-300/90">
              <Mail className="w-4 h-4 text-[#E2B45E] shrink-0" />
              <a 
                href="mailto:connectshortlet@gmail.com"
                className="hover:text-[#E2B45E] transition-colors"
              >
                connectshortlet@gmail.com
              </a>
            </div>
            <div className="flex items-center gap-2 text-stone-300/90">
              <Phone className="w-4 h-4 text-[#E2B45E] shrink-0" />
              <a 
                href="tel:+2347078514349"
                className="hover:text-[#E2B45E] transition-colors"
              >
                +234 707 851 4349
              </a>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={officialWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-semibold rounded-lg bg-[#F5F1EA] text-[#161412] hover:bg-[#EFE4D1] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#9A6B32]" />
              Chat Official WhatsApp Desk
            </a>

            <div className="flex items-center gap-2" aria-label="Social media">
              {SOCIAL_LINKS.map((item) =>
                item.href ? (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className="w-10 h-10 rounded-full border border-white/15 bg-white/5 text-stone-300 hover:border-[#E2B45E]/60 hover:text-[#E2B45E] inline-flex items-center justify-center transition-colors"
                  >
                    {item.icon}
                  </a>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`${item.label} (link coming soon)`}
                    title={`${item.label} (link coming soon)`}
                    className="w-10 h-10 rounded-full border border-white/15 bg-white/5 text-stone-300 hover:border-[#E2B45E]/60 hover:text-[#E2B45E] inline-flex items-center justify-center transition-colors cursor-default"
                  >
                    {item.icon}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#E2B45E] uppercase tracking-wider text-[11px]">
            Marketplace
          </p>
          <ul className="space-y-2">
            <li>
              <button
                type="button"
                onClick={() => onNavigate("explore")}
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                Explore Verified Listings
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("saved")}
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                Saved Shortlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("bookings")}
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                My Bookings &amp; Receipts
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate("portals")}
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                Partner Portal
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-[#E2B45E] uppercase tracking-wider text-[11px]">
            Legal
          </p>
          <ul className="space-y-2">
            <li>
              <Link
                href="/terms"
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                Terms of Service
              </Link>
            </li>
            <li>
              <Link
                href="/privacy"
                className="text-stone-300/85 hover:text-[#F5F1EA] transition-colors"
              >
                Privacy &amp; ID Retention Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 pb-24 md:pb-5 px-4 text-center space-y-1.5">
        <p className="text-[11px] text-stone-400">
          © {new Date().getFullYear()} Shortlet Connect Nigeria<span className="hidden sm:inline">. All published listing media is watermarked and curated.</span>
        </p>
        <p className="text-[10px] text-stone-500 leading-relaxed">
          Built by Dreamily Tech Studio · Product Manager:{" "}
          <a
            href="https://www.linkedin.com/in/vivianonwuka?utm_source=share_via&utm_content=profile&utm_medium=member_ios"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-stone-600 underline-offset-2 hover:text-stone-300 transition-colors"
          >
            Vivian Onwuka
          </a>
          {" "}· Developer:{" "}
          <a
            href="https://stephenmayowa.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-stone-600 underline-offset-2 hover:text-stone-300 transition-colors"
          >
            Stephen Mayowa
          </a>
        </p>
      </div>
    </footer>
  );
}
