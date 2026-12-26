import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, MessageCircle } from "lucide-react";

export interface LegalTocItem {
  id: string;
  label: string;
}

interface LegalDocumentLayoutProps {
  current: "terms" | "privacy";
  eyebrow: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  toc: LegalTocItem[];
  children: React.ReactNode;
}

function getOfficialWhatsAppUrl() {
  const raw = process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER ?? "2347078514349";
  const digits = raw.replace(/\D/g, "") || "2347078514349";
  return `https://wa.me/${digits}?text=${encodeURIComponent(
    "Hello Shortlet Connect, I have a question regarding your Terms of Service or Privacy Policy."
  )}`;
}

export function LegalDocumentLayout({
  current,
  eyebrow,
  title,
  subtitle,
  effectiveDate,
  toc,
  children,
}: LegalDocumentLayoutProps) {
  const waUrl = getOfficialWhatsAppUrl();

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#111318] flex flex-col">
      {/* Minimal 3-Zone Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-stone-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B32] rounded-md"
          >
            <Image
              src="/images/logo-mark.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 object-contain shrink-0"
            />
            <span className="font-display text-base font-semibold tracking-tight text-[#111318]">
              Shortlet Connect
            </span>
          </Link>

          <nav
            aria-label="Legal navigation"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <Link
              href="/terms"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111318] ${
                current === "terms"
                  ? "text-[#111318] underline underline-offset-8 decoration-[#9A6B32] decoration-2"
                  : ""
              }`}
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111318] ${
                current === "privacy"
                  ? "text-[#111318] underline underline-offset-8 decoration-[#9A6B32] decoration-2"
                  : ""
              }`}
            >
              Privacy Policy
            </Link>
          </nav>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-[#111318] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Marketplace
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {/* Document Header */}
        <header className="max-w-3xl pb-8 mb-10 border-b border-stone-200 space-y-3">
          <p className="text-xs font-medium text-[#9A6B32] tracking-wide">
            {eyebrow}
          </p>
          <h1
            className="font-display font-semibold text-[#111318] tracking-tight text-balance"
            style={{ fontSize: "clamp(2rem, 4vw, 3rem)", lineHeight: "1.1" }}
          >
            {title}
          </h1>
          <p className="text-base text-stone-600 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-stone-500">
            <span>Effective {effectiveDate}</span>
            <span aria-hidden="true">·</span>
            <span>Shortlet Connect Nigeria</span>
            <span aria-hidden="true">·</span>
            <span>Applies to guests, partners, and property owners</span>
          </div>
        </header>

        {/* Mobile Document Switch */}
        <div className="sm:hidden flex items-center gap-2 mb-8 pb-4 border-b border-stone-200">
          <Link
            href="/terms"
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              current === "terms"
                ? "bg-[#111318] text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            Terms of Service
          </Link>
          <Link
            href="/privacy"
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              current === "privacy"
                ? "bg-[#111318] text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            Privacy Policy
          </Link>
        </div>

        {/* Two-Column Reading Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <p className="text-xs font-semibold text-[#111318] mb-3">
              On this page
            </p>
            <nav aria-label="Section index" className="space-y-1.5 border-l border-stone-200 pl-4">
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block py-1 text-xs leading-snug text-stone-600 hover:text-[#111318] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-8 pt-6 border-t border-stone-200 space-y-2.5">
              <p className="text-xs text-stone-600 leading-relaxed">
                Questions about this policy?
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#D4A259]" aria-hidden="true" />
                Chat WhatsApp Desk
              </a>
            </div>
          </aside>

          {/* Article Body */}
          <article className="lg:col-span-9 bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 space-y-10 text-[15px] text-stone-700 leading-relaxed">
            {children}

            <div className="pt-8 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display font-semibold text-[#111318] text-base">
                  Need help with a booking or policy question?
                </p>
                <p className="text-sm text-stone-600">
                  Our support desk is available 08:00 – 22:00 WAT, 7 days a week.
                </p>
              </div>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#D4A259]" aria-hidden="true" />
                Chat Official WhatsApp Desk
              </a>
            </div>
          </article>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-stone-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} Shortlet Connect Nigeria. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-[#111318] transition-colors">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-[#111318] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/" className="hover:text-[#111318] transition-colors">
              Marketplace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
