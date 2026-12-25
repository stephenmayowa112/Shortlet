"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import type { AppView } from "@/components/Navbar";
import { useMarketplace } from "@/components/MarketplaceProvider";

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { systemConfig } = useMarketplace();
  const digits = systemConfig.officialWhatsAppNumber.replace(/\D/g, "") || "2348090001234";
  const officialWaUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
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
          <div>
            <a
              href={officialWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-semibold rounded-lg bg-[#F5F1EA] text-[#161412] hover:bg-[#EFE4D1] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#9A6B32]" />
              Chat Official WhatsApp Desk
            </a>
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
