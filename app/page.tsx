"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { MarketplaceProvider, useMarketplace } from "@/components/MarketplaceProvider";
import { Navbar, type AppView } from "@/components/Navbar";
import { MarketplaceView } from "@/components/MarketplaceView";
import type { PolicySectionId } from "@/components/LegalPagesView";
import { Footer } from "@/components/Footer";
import type { PublicListing } from "@/lib/types";

const ListingDetailModal = dynamic(
  () => import("@/components/ListingDetailModal").then((mod) => mod.ListingDetailModal),
  { ssr: false }
);

const CustomerBookingsView = dynamic(
  () => import("@/components/CustomerBookingsView").then((mod) => mod.CustomerBookingsView),
  {
    ssr: false,
    loading: () => (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-stone-200 p-6 animate-pulse">
              <div className="h-5 bg-stone-200 rounded w-3/4 mb-4" />
              <div className="h-4 bg-stone-200 rounded w-1/2 mb-3" />
              <div className="h-3 bg-stone-200 rounded w-full mb-2" />
              <div className="h-3 bg-stone-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      </div>
    ),
  }
);

const PortalsContainer = dynamic(
  () => import("@/components/PortalsContainer").then((mod) => mod.PortalsContainer),
  {
    ssr: false,
    loading: () => (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-8 animate-pulse">
            <div className="h-6 bg-stone-200 rounded w-1/3 mb-6" />
            <div className="space-y-3">
              <div className="h-4 bg-stone-200 rounded w-full" />
              <div className="h-4 bg-stone-200 rounded w-5/6" />
              <div className="h-4 bg-stone-200 rounded w-4/6" />
            </div>
          </div>
        </div>
      </div>
    ),
  }
);

const LegalPagesView = dynamic(
  () => import("@/components/LegalPagesView").then((mod) => mod.LegalPagesView),
  {
    ssr: false,
    loading: () => (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-sm text-stone-500">
        Loading policies...
      </div>
    ),
  }
);

function ShortletConnectAppShell() {
  const { publicListings, toastMessage } = useMarketplace();
  const [activeView, setActiveView] = useState<AppView>("explore");
  const [policySection, setPolicySection] = useState<PolicySectionId>("about");
  const [selectedListing, setSelectedListing] = useState<PublicListing | null>(null);
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);

  // Deep-link resolution for canonical WhatsApp URLs: /?listing=SC-APT-101 (MSG-03)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const listingParam = params.get("listing");
    if (!listingParam) return;
    const found = publicListings.find((l) => l.listingId === listingParam);
    if (!found) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setSelectedListing(found);
      }
    });
    return () => {
      active = false;
    };
  }, [publicListings]);

  const handleNavigate = (view: AppView, nextPolicySection?: PolicySectionId) => {
    if (nextPolicySection) {
      setPolicySection(nextPolicySection);
    }
    setActiveView(view);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleOpenListing = (listing: PublicListing, featureIds: string[] = []) => {
    setSelectedListing(listing);
    setSelectedFeatureIds(featureIds);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("listing", listing.listingId);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleCloseListing = () => {
    setSelectedListing(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("listing");
      window.history.replaceState({}, "", url.toString());
    }
  };

  return (
    <div className="ambient-canvas min-h-screen flex flex-col bg-[#F8F7F4] text-[#111318]">
      {/* Skip to content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#D4A259] focus:text-[#111318] focus:font-semibold focus:rounded-lg focus:shadow-lg"
      >
        Skip to content
      </a>

      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      <main id="main-content" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {activeView === "explore" && (
              <MarketplaceView
                onSelectListing={handleOpenListing}
                onNavigateToPortals={() => handleNavigate("portals")}
              />
            )}

            {activeView === "saved" && (
              <CustomerBookingsView
                mode="saved"
                onOpenListing={(listing) => handleOpenListing(listing)}
              />
            )}

            {activeView === "bookings" && (
              <CustomerBookingsView
                mode="bookings"
                onOpenListing={(listing) => handleOpenListing(listing)}
              />
            )}

            {activeView === "portals" && <PortalsContainer />}

            {activeView === "policies" && (
              <LegalPagesView key={policySection} initialSection={policySection} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigate} />

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          selectedFeatureIds={selectedFeatureIds}
          onClose={handleCloseListing}
          onNavigateToBookings={() => {
            handleCloseListing();
            handleNavigate("bookings");
          }}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-50 sm:max-w-md px-4 py-3 rounded-xl bg-[#111318] text-white text-xs font-medium shadow-xl border border-stone-700 text-center sm:text-left"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <ErrorBoundary>
      <MarketplaceProvider>
        <ShortletConnectAppShell />
      </MarketplaceProvider>
    </ErrorBoundary>
  );
}
