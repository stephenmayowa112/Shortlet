"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import Image from "next/image";
import {
  Search,
  SlidersHorizontal,
  Heart,
  Star,
  MapPin,
  ShieldCheck,
  Video,
  MessageCircle,
  X,
  Building2,
  Car,
  Ship,
  ArrowRight,
} from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import { filterPublicListings } from "@/lib/domain/search";
import { formatNairaFromKobo } from "@/lib/domain/pricing";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { TrustSection } from "@/components/TrustSection";
import type {
  ApartmentSpecs,
  BoatSpecs,
  CarSpecs,
  FeatureGroup,
  ListingCategory,
  PublicListing,
} from "@/lib/types";

interface MarketplaceViewProps {
  onSelectListing: (listing: PublicListing, activeFeatureIds: string[]) => void;
  onNavigateToPortals: () => void;
}

const FEATURE_GROUP_LABELS: Record<FeatureGroup, string> = {
  entertainment: "Entertainment",
  views: "Views & Outdoor",
  arrangement: "Arrangement",
  service: "Service Level",
  booking_payment: "Booking & Payment",
  house_rules: "House Rules",
};

export function MarketplaceView({
  onSelectListing,
  onNavigateToPortals,
}: MarketplaceViewProps) {
  const { publicListings, featureCatalogue, guestSavedIds, toggleGuestSave, systemConfig } =
    useMarketplace();

  const collectionRef = useRef<HTMLElement | null>(null);

  const [category, setCategory] = useState<ListingCategory | "all">("all");
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [maxPriceNaira, setMaxPriceNaira] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [selectedFeatureIds, setSelectedFeatureIds] = useState<string[]>([]);
  const [smokingAllowedOnly, setSmokingAllowedOnly] = useState(false);
  const [partyAllowedOnly, setPartyAllowedOnly] = useState(false);
  const [djAllowedOnly, setDjAllowedOnly] = useState(false);
  const [minGatheringCapacity, setMinGatheringCapacity] = useState("");
  const [mobileSearchExpanded, setMobileSearchExpanded] = useState(false);

  const officialWaDigits = systemConfig.officialWhatsAppNumber.replace(/\D/g, "") || "2348090001234";
  const officialWaUrl = `https://wa.me/${officialWaDigits}?text=${encodeURIComponent(
    "Hello Shortlet Connect, I would like to book a verified apartment or request a live video inspection."
  )}`;

  const handleBookVerifiedApartment = () => {
    setCategory("apartment");
    collectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activeCatalogue = useMemo(
    () =>
      featureCatalogue
        .filter((f) => f.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [featureCatalogue]
  );

  const groupedCatalogue = useMemo(() => {
    const groups: Record<FeatureGroup, typeof activeCatalogue> = {
      entertainment: [],
      views: [],
      arrangement: [],
      service: [],
      booking_payment: [],
      house_rules: [],
    };
    for (const item of activeCatalogue) {
      groups[item.group]?.push(item);
    }
    return groups;
  }, [activeCatalogue]);

  const filteredListings = useMemo(() => {
    const maxKobo = maxPriceNaira.trim()
      ? Math.round(Number(maxPriceNaira) * 100)
      : undefined;
    const minCap = minGatheringCapacity.trim()
      ? Math.max(0, Math.floor(Number(minGatheringCapacity)))
      : undefined;

    return filterPublicListings(
      publicListings,
      {
        category,
        keyword,
        location,
        maxPriceKobo: Number.isFinite(maxKobo) ? maxKobo : undefined,
        selectedFeatureIds,
        smokingAllowedOnly,
        partyAllowedOnly,
        djAllowedOnly,
        minGatheringCapacity: Number.isFinite(minCap) ? minCap : undefined,
      },
      featureCatalogue
    );
  }, [
    category,
    djAllowedOnly,
    featureCatalogue,
    keyword,
    location,
    maxPriceNaira,
    minGatheringCapacity,
    partyAllowedOnly,
    publicListings,
    selectedFeatureIds,
    smokingAllowedOnly,
  ]);

  const activeFilterCount =
    selectedFeatureIds.length +
    (smokingAllowedOnly ? 1 : 0) +
    (partyAllowedOnly ? 1 : 0) +
    (djAllowedOnly ? 1 : 0) +
    (minGatheringCapacity ? 1 : 0);

  const toggleFeature = (featureId: string) => {
    setSelectedFeatureIds((prev) =>
      prev.includes(featureId)
        ? prev.filter((id) => id !== featureId)
        : [...prev, featureId]
    );
  };

  const clearAllFilters = () => {
    setCategory("all");
    setKeyword("");
    setLocation("");
    setMaxPriceNaira("");
    setSelectedFeatureIds([]);
    setSmokingAllowedOnly(false);
    setPartyAllowedOnly(false);
    setDjAllowedOnly(false);
    setMinGatheringCapacity("");
  };

  const categoryCounts = useMemo(() => {
    return {
      apartment: publicListings.filter((l) => l.category === "apartment").length,
      car: publicListings.filter((l) => l.category === "car").length,
      boat: publicListings.filter((l) => l.category === "boat").length,
    };
  }, [publicListings]);

  return (
    <div className="space-y-10 sm:space-y-16 pb-12 sm:pb-20">
      {/* 1. Minimal Hero with Integrated Search (Cocos-inspired) */}
      <section className="relative bg-[#111318]">
        <div className="relative min-h-[85vh] sm:min-h-[90vh] w-full flex items-center justify-center">
          <Image
            src="/images/hero_lagos_penthouse.jpg"
            alt="Luxury Lagos penthouse"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/20" />

          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 sm:space-y-8"
            >
              {/* Minimal Headline */}
              <h1
                className="font-display font-semibold text-white tracking-tight"
                style={{
                  fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
                  lineHeight: "1.1",
                  textShadow: "0 2px 20px rgba(0,0,0,0.3)",
                }}
              >
                Verified Lagos Shortlets
              </h1>

              {/* Integrated Search Widget - Desktop */}
              <div className="hidden sm:block max-w-4xl mx-auto">
                <div className="bg-white rounded-2xl shadow-2xl p-2 flex items-center gap-2">
                  {/* Category Selector */}
                  <div className="flex-1 flex gap-1 border-r border-stone-200 pr-2">
                    <button
                      type="button"
                      onClick={() => setCategory("apartment")}
                      className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                        category === "apartment"
                          ? "bg-[#111318] text-white"
                          : "text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      Apartments
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategory("car")}
                      className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                        category === "car"
                          ? "bg-[#111318] text-white"
                          : "text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      Cars
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategory("boat")}
                      className={`flex-1 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                        category === "boat"
                          ? "bg-[#111318] text-white"
                          : "text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      Boats
                    </button>
                  </div>

                  {/* Location Input */}
                  <div className="flex-1 px-4 py-3">
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Lekki, Ikoyi, VI..."
                      className="w-full text-sm text-[#111318] placeholder:text-stone-400 focus:outline-none"
                    />
                  </div>

                  {/* Search Button */}
                  <button
                    type="button"
                    onClick={handleBookVerifiedApartment}
                    className="px-8 py-3 rounded-xl bg-[#D4A259] hover:bg-[#C49147] text-white font-semibold text-sm transition-colors shadow-lg"
                  >
                    Search
                  </button>
                </div>
              </div>

              {/* Mobile Search Trigger */}
              <div className="sm:hidden">
                <button
                  type="button"
                  onClick={() => setMobileSearchExpanded(true)}
                  className="w-full bg-white rounded-2xl px-6 py-4 shadow-2xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <Search className="w-5 h-5 text-stone-400" />
                    <span className="text-sm text-stone-600 font-medium">
                      {category === "apartment" ? "Apartments" : category === "car" ? "Cars" : "Boats"}
                      {location && ` · ${location}`}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-stone-400" />
                </button>
              </div>

              {/* Subtle Tagline Below Search */}
              <p className="text-white/90 text-sm sm:text-base font-medium" style={{ textShadow: "0 1px 10px rgba(0,0,0,0.3)" }}>
                See before you pay · No double booking
              </p>
            </motion.div>
          </div>
        </div>

            {/* Interactive Search & Category Bar */}
            <div
              className={`${
                mobileSearchExpanded ? "block" : "hidden sm:block"
              } mt-6 sm:mt-7 bg-white rounded-xl p-3 sm:p-4 shadow-xl border border-stone-200/90 max-w-5xl`}
            >
              <div className="flex sm:hidden items-center justify-between pb-2.5 mb-2.5 border-b border-stone-200/80">
                <span className="text-xs font-semibold text-[#111318] tracking-wide">
                  Search &amp; Filters
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSearchExpanded(false)}
                  aria-label="Close search and filters"
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-[#111318] px-2 py-1 rounded-md"
                >
                  <X className="w-4 h-4" />
                  Close
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 mb-3 border-b border-stone-200/80">
                <div
                  role="tablist"
                  aria-label="Listing categories"
                  className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto no-scrollbar max-w-full"
                >
                  {(
                    [
                      { id: "all", label: `All (${publicListings.length})` },
                      { id: "apartment", label: `Apartments (${categoryCounts.apartment})` },
                      { id: "car", label: `Cars (${categoryCounts.car})` },
                      { id: "boat", label: `Boats (${categoryCounts.boat})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={category === tab.id}
                      onClick={() => setCategory(tab.id)}
                      className={`px-3 min-h-[38px] sm:min-h-[34px] text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        category === tab.id
                          ? "bg-[#111318] text-white"
                          : "text-stone-600 hover:text-[#111318]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {(category === "all" || category === "apartment") && (
                  <button
                    type="button"
                    onClick={() => setMoreFiltersOpen((v) => !v)}
                    className={`inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] sm:min-h-[38px] text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto ${
                      moreFiltersOpen || activeFilterCount > 0
                        ? "border-[#111318] bg-[#111318] text-white"
                        : "border-stone-300 text-[#111318] hover:bg-stone-100"
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    More Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
                <div className="sm:col-span-5 relative">
                  <label htmlFor="sc-keyword-search" className="sr-only">
                    Search keywords or amenities
                  </label>
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="sc-keyword-search"
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Try “private pool”, “cinema”, “self compound”"
                    className="w-full h-11 pl-10 pr-3 text-base sm:text-sm rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-4 relative">
                  <label htmlFor="sc-location-search" className="sr-only">
                    Area or city
                  </label>
                  <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="sc-location-search"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Area (Lekki Phase 1, Old Ikoyi, VI)"
                    className="w-full h-11 pl-10 pr-3 text-base sm:text-sm rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="sc-max-price" className="sr-only">
                    Maximum rate in Naira
                  </label>
                  <input
                    id="sc-max-price"
                    type="number"
                    min={0}
                    step={10000}
                    value={maxPriceNaira}
                    onChange={(e) => setMaxPriceNaira(e.target.value)}
                    placeholder="Max rate (₦)"
                    className="w-full h-11 px-3.5 text-base sm:text-sm font-mono tabular-nums rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:font-sans placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
                  />
                </div>
              </div>

              {/* Structured "More Filters" Panel for Apartments (WEB-04) */}
              {moreFiltersOpen && (category === "all" || category === "apartment") && (
                <div className="mt-4 pt-4 border-t border-stone-200 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-stone-600">
                      Filter by verified apartment features and house rules.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-medium text-[#9A6B32] hover:underline"
                    >
                      Reset all filters
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {(Object.keys(groupedCatalogue) as FeatureGroup[]).map((groupKey) => {
                      const items = groupedCatalogue[groupKey];
                      if (!items || items.length === 0) return null;
                      return (
                        <fieldset key={groupKey} className="space-y-2">
                          <legend className="text-xs font-semibold text-[#111318] tracking-wide">
                            {FEATURE_GROUP_LABELS[groupKey]}
                          </legend>
                          <div className="space-y-1.5">
                            {items.map((feat) => {
                              const checked = selectedFeatureIds.includes(feat.featureId);
                              return (
                                <label
                                  key={feat.featureId}
                                  className="flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer select-none"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleFeature(feat.featureId)}
                                    className="w-4 h-4 rounded border-stone-300 text-[#111318] focus:ring-[#9A6B32]"
                                  />
                                  <span>{feat.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </fieldset>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-stone-100">
                    <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={smokingAllowedOnly}
                        onChange={(e) => setSmokingAllowedOnly(e.target.checked)}
                        className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                      />
                      Smoking explicitly allowed
                    </label>
                    <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={partyAllowedOnly}
                        onChange={(e) => setPartyAllowedOnly(e.target.checked)}
                        className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                      />
                      Party explicitly allowed
                    </label>
                    <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={djAllowedOnly}
                        onChange={(e) => setDjAllowedOnly(e.target.checked)}
                        className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                      />
                      DJ explicitly allowed
                    </label>
                    <div>
                      <label
                        htmlFor="sc-min-capacity"
                        className="block text-xs font-medium text-stone-600 mb-1"
                      >
                        Min. gathering capacity
                      </label>
                      <input
                        id="sc-min-capacity"
                        type="number"
                        min={1}
                        max={200}
                        value={minGatheringCapacity}
                        onChange={(e) => setMinGatheringCapacity(e.target.value)}
                        placeholder="e.g. 15 guests"
                        className="w-full h-9 px-3 text-sm font-mono tabular-nums rounded-lg border border-stone-200 bg-white text-[#111318]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileSearchExpanded(false)}
                className="sm:hidden mt-3 w-full h-11 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 transition-colors"
              >
                Show {filteredListings.length} Listing{filteredListings.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Quick-Entry Strip (WEB-01) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              cat: "apartment" as const,
              title: "Shortlet Apartments",
              subtitle: `Lekki, Ikoyi & Victoria Island · ${categoryCounts.apartment} verified properties`,
              icon: Building2,
            },
            {
              cat: "car" as const,
              title: "Executive Cars",
              subtitle: `Chauffeur-driven luxury fleet · ${categoryCounts.car} available`,
              icon: Car,
            },
            {
              cat: "boat" as const,
              title: "Lagoon Boats & Yachts",
              subtitle: `Private lagoon yacht charters · ${categoryCounts.boat} available`,
              icon: Ship,
            },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = category === item.cat;
            return (
              <button
                key={item.cat}
                type="button"
                onClick={() => {
                  setCategory(isSelected ? "all" : item.cat);
                  collectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`text-left p-6 rounded-xl border transition-all duration-200 hover:shadow-lg hover:-translate-y-1 ${
                  isSelected
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-white text-[#111318] border-stone-200 hover:border-stone-400"
                }`}
              >
                <div className="flex items-center mb-3">
                  <Icon
                    className={`w-5 h-5 ${
                      isSelected ? "text-amber-300" : "text-[#9A6B32]"
                    }`}
                  />
                </div>
                <h2 className="font-display text-lg font-semibold mb-1.5">{item.title}</h2>
                <p
                  className={`text-sm leading-relaxed ${
                    isSelected ? "text-stone-300" : "text-stone-600"
                  }`}
                >
                  {item.subtitle}
                </p>
                <div className="mt-3 inline-flex items-center gap-1 text-sm font-medium">
                  <span>Explore</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Trust Signals Section */}
      <TrustSection />

      {/* 4. Testimonials Section */}
      <TestimonialsSection />

      {/* 5. Approved Inventory Collection Grid */}
      <section
        id="featured-collection"
        ref={collectionRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 scroll-mt-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111318] tracking-tight">
              Featured Collection
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Showing {filteredListings.length} of {publicListings.length} verified listing
              {publicListings.length === 1 ? "" : "s"}.
            </p>
          </div>
          {(keyword || location || maxPriceNaira || activeFilterCount > 0 || category !== "all") && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-[#111318]"
            >
              <X className="w-4 h-4" />
              Clear filters
            </button>
          )}
        </div>

        {filteredListings.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#111318]">
              No listings match those exact filters
            </p>
            <p className="text-sm text-stone-600 max-w-md mx-auto">
              Try removing a filter or searching another area.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-2 inline-flex items-center px-4 py-2 text-sm font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800"
            >
              Show All Listings
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredListings.map((listing) => {
              const isSaved = guestSavedIds.includes(listing.listingId);
              const basisLabel =
                listing.category === "apartment"
                  ? "/ night"
                  : listing.category === "car"
                  ? "/ day"
                  : "/ hour";

              const metaParts: string[] = [
                listing.category.charAt(0).toUpperCase() + listing.category.slice(1),
                listing.area,
              ];

              let shortHeadlinePrefix = listing.area;
              if (listing.category === "apartment" && listing.specs) {
                const s = listing.specs as ApartmentSpecs;
                metaParts.push(`${s.bedrooms} Beds`);
                shortHeadlinePrefix = `${s.bedrooms}-Bed ${listing.area}`;
                if (listing.rules?.maxGatheringGuests) {
                  metaParts.push(`Up to ${listing.rules.maxGatheringGuests} guests`);
                }
              } else if (listing.category === "car" && listing.specs) {
                const s = listing.specs as CarSpecs;
                metaParts.push(s.chauffeurIncluded ? "Chauffeur included" : "Self-drive");
                shortHeadlinePrefix = `${s.makeModel} (${listing.area})`;
              } else if (listing.category === "boat" && listing.specs) {
                const s = listing.specs as BoatSpecs;
                metaParts.push(`Up to ${s.passengerCapacity} passengers`);
                shortHeadlinePrefix = `${s.vesselType} (${listing.area})`;
              }

              const featureSummary = listing.featureIds
                .slice(0, 3)
                .map(
                  (fid) =>
                    featureCatalogue.find((c) => c.featureId === fid)?.label ??
                    fid.replace(/_/g, " ")
                )
                .join(" · ");

              return (
                <article
                  key={listing.listingId}
                  className="group bg-white border border-stone-200/90 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* 4:3 Watermarked Photography */}
                  <div className="relative aspect-[4/3] bg-stone-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSelectListing(listing, selectedFeatureIds)}
                      className="w-full h-full block text-left focus-visible:outline-none"
                    >
                      <Image
                        src={listing.watermarkedPhotos[0]}
                        alt={listing.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </button>

                    <button
                      type="button"
                      aria-label={isSaved ? "Remove from saved listings" : "Save listing for later"}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGuestSave(listing.listingId);
                      }}
                      className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/95 backdrop-blur-sm flex items-center justify-center text-[#111318] shadow-sm hover:bg-white transition-colors"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isSaved ? "fill-red-600 text-red-600" : "text-stone-700"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Clean Unboxed Metadata & Pricing */}
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                        <span className="truncate">{metaParts.join(" · ")}</span>
                        {listing.category === "apartment" &&
                          typeof listing.averageRating === "number" && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#111318] shrink-0">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              {listing.averageRating.toFixed(1)}
                            </span>
                          )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectListing(listing, selectedFeatureIds)}
                        className="text-left block w-full"
                      >
                        <h3 className="font-display text-base font-semibold text-[#111318] leading-snug group-hover:text-[#9A6B32] transition-colors">
                          {listing.title}
                        </h3>
                      </button>

                      {featureSummary && (
                        <p className="text-xs text-stone-500 leading-relaxed">
                          {featureSummary}
                        </p>
                      )}

                      <p className="text-xs text-stone-500">
                        Listed by: {listing.originatorDisplayName}
                        {listing.verifiedPropertyBadge ? " · Verified Property" : ""}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 space-y-2.5">
                      <p className="text-sm font-semibold text-[#111318] leading-snug">
                        <span>{shortHeadlinePrefix}</span>
                        {" — "}
                        <span className="font-mono tabular-nums">
                          {formatNairaFromKobo(listing.rateKobo)}
                        </span>{" "}
                        <span className="font-normal text-stone-600">{basisLabel}</span>
                        {" — "}
                        <span className="text-emerald-700 font-semibold">Verified ✅</span>
                      </p>

                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[11px] text-stone-500">
                          + ₦30,000 service charge / unit
                        </p>

                        <button
                          type="button"
                          onClick={() => onSelectListing(listing, selectedFeatureIds)}
                          className="px-4 min-h-[44px] sm:min-h-[38px] text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          View &amp; Book
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Managed Trust & Hospitality Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-2">
            <Video className="w-5 h-5 text-[#9A6B32]" />
            <h3 className="font-display text-lg font-semibold text-[#111318]">
              See Apartment on Live Video Before You Pay
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Before paying, request a live video tour hosted by our team together with the agent and on-site housekeeper.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#9A6B32]" />
            <h3 className="font-display text-lg font-semibold text-[#111318]">
              Verified Listings &amp; No Double Booking
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Every stay, car, and boat is checked before going live. Confirmed dates are locked automatically so your reservation is never double-booked, and exact addresses are shared after confirmation.
            </p>
          </div>
          <div className="space-y-3">
            <MessageCircle className="w-5 h-5 text-[#9A6B32]" />
            <h3 className="font-display text-lg font-semibold text-[#111318]">
              Partner With Shortlet Connect
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Agents, property owners, and managers get dedicated verified dashboards with watermark protection on every listing photo.
            </p>
            <button
              type="button"
              onClick={onNavigateToPortals}
              className="text-sm font-semibold text-[#9A6B32] hover:underline"
            >
              Open Partner &amp; Admin Portals →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
