"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  BriefcaseBusiness,
  CalendarCheck,
  Compass,
  Heart,
  Menu,
  X,
} from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import { AuthModal } from "@/components/AuthModal";

export type AppView = "explore" | "saved" | "bookings" | "portals";

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export function Navbar({ activeView, onNavigate }: NavbarProps) {
  const { authenticatedUser, guestSavedIds, signOutUser, activeRole } = useMarketplace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const overlayHero = activeView === "explore" && !isScrolled && !mobileMenuOpen;

  // Only show Portals link for partner/admin/super_admin roles
  const canAccessPortals = authenticatedUser && [
    "partner",
    "agent", 
    "property_owner",
    "property_manager",
    "operational_admin",
    "admin",
    "super_admin"
  ].includes(activeRole);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "explore", label: "Explore" },
    { id: "saved", label: guestSavedIds.length > 0 ? `Saved (${guestSavedIds.length})` : "Saved" },
    { id: "bookings", label: "My Bookings" },
    ...(canAccessPortals ? [{ id: "portals" as AppView, label: "Portals" }] : []),
  ];

  const mobileTabs: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }> = [
    { id: "explore", label: "Explore", icon: Compass },
    { id: "saved", label: "Saved", icon: Heart, badgeCount: guestSavedIds.length },
    { id: "bookings", label: "Bookings", icon: CalendarCheck },
    ...(canAccessPortals ? [{ id: "portals" as AppView, label: "Portals", icon: BriefcaseBusiness }] : []),
  ];

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header
        className={`${
          activeView === "explore" ? "fixed" : "sticky"
        } top-0 inset-x-0 z-40 transition-colors duration-300 ${
          overlayHero
            ? "bg-gradient-to-b from-black/65 via-black/25 to-transparent"
            : "glass-header"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Wordmark (single text element, no clutter) */}
          <button
            type="button"
            onClick={() => handleNav("explore")}
            className={`font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 min-h-[44px] flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45E] rounded transition-colors ${
              overlayHero
                ? "text-[#F7F3EC] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]"
                : "text-[#111318]"
            }`}
          >
            <Image
              src="/images/logo-mark.png"
              alt=""
              width={40}
              height={40}
              priority
              className="h-10 w-10 shrink-0 object-contain"
            />
            <span>Shortlet Connect</span>
          </button>

          {/* Zone 2: concise single-line text nav links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45E] rounded ${
                    overlayHero
                      ? isActive
                        ? "text-[#F7F3EC] font-semibold"
                        : "text-white/85 hover:text-white"
                      : isActive
                      ? "text-[#111318] font-semibold"
                      : "text-stone-600 hover:text-[#111318]"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className={`absolute left-0 right-0 -bottom-[19px] h-[2px] ${
                        overlayHero ? "bg-[#E2B45E]" : "bg-[#111318]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center gap-2 shrink-0">
            {authenticatedUser ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className={`hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  overlayHero
                    ? "border border-white/40 bg-black/25 backdrop-blur-md text-[#F7F3EC] hover:bg-white/15"
                    : "clay-control border border-stone-300 bg-[#F8F7F4] text-[#111318] hover:bg-stone-100"
                }`}
              >
                Sign Out
              </button>
            ) : (
              <>
                <a
                  href="/signup"
                  className={`hidden md:inline-flex items-center px-5 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    overlayHero
                      ? "border border-white/40 bg-transparent text-white hover:bg-white/10"
                      : "border border-stone-300 bg-transparent text-[#111318] hover:bg-stone-100"
                  }`}
                >
                  Sign Up
                </a>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className={`hidden md:inline-flex items-center px-5 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    overlayHero
                      ? "bg-[#F5F1EA]/95 text-[#111318] shadow-[0_6px_20px_rgba(0,0,0,0.22)] hover:bg-white"
                      : "clay-control bg-[#111318] text-white hover:bg-stone-800"
                  }`}
                >
                  Sign In
                </button>
              </>
            )}

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors ${
                overlayHero
                  ? "text-white hover:bg-white/15"
                  : "text-[#111318] hover:bg-stone-200/70"
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Secondary Drawer (Policies & Staff Sign-In) */}
        {mobileMenuOpen && (
          <div className="glass-panel md:hidden border-t border-stone-200 px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                  activeView === item.id
                    ? "bg-[#111318] text-white"
                    : "text-stone-700 hover:bg-stone-200/60"
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
            <div className="pt-2 border-t border-stone-200">
              {authenticatedUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOutUser();
                  }}
                  className="w-full min-h-[44px] px-4 text-sm font-semibold rounded-lg border border-stone-300 text-[#111318] truncate"
                >
                  Sign Out ({authenticatedUser.email})
                </button>
              ) : (
                <div className="space-y-2">
                  <a
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="clay-control w-full min-h-[44px] px-4 text-sm font-semibold rounded-lg border border-stone-300 text-[#111318] flex items-center justify-center"
                  >
                    Sign Up
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="clay-control w-full min-h-[44px] px-4 text-sm font-semibold rounded-lg bg-[#111318] text-white"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 rounded-t-[26px] bg-[#FAF6F0]/95 backdrop-blur-md shadow-[0_-8px_28px_rgba(0,0,0,0.16)] pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center px-1">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] w-full gap-0.5 transition-colors ${
                  isActive ? "text-[#B8862B]" : "text-[#4A4640]"
                }`}
              >
                <span className="relative">
                  <Icon
                    className={`w-[22px] h-[22px] ${
                      isActive ? "text-[#B8862B] stroke-[2]" : "text-[#4A4640] stroke-[1.7]"
                    }`}
                  />
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#111318] text-white font-mono text-[10px] leading-4 text-center tabular-nums">
                      {item.badgeCount}
                    </span>
                  ) : null}
                </span>
                <span
                  className={`text-[10.5px] tracking-tight ${
                    isActive ? "font-semibold text-[#B8862B]" : "font-medium text-[#4A4640]"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </>
  );
}
