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
  ArrowRight,
  BedDouble,
  Car,
  Ship,
} from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import { filterPublicListings } from "@/lib/domain/search";
import { formatNairaFromKobo } from "@/lib/domain/pricing";
import { HeroSlideshow } from "@/components/HeroSlideshow";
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
}: MarketplaceViewProps) {
  const { publicListings, featureCatalogue, guestSavedIds, toggleGuestSave } =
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

  const handleSearch = () => {
    setMobileSearchExpanded(false);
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
      {/* 1. Full-Viewport Luxury Hero Slideshow with Integrated Search */}
      <HeroSlideshow
        mobileContent={
          <>
            {/* Top group: left-aligned serif headline, single-line highlights, and pill search */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="px-5 space-y-5"
            >
              <div className="space-y-3">
                <h1
                  className="font-serif font-medium text-[#F7F3EC] tracking-[-0.025em]"
                  style={{
                    fontSize: "clamp(2.55rem, 11.8vw, 3.25rem)",
                    lineHeight: "1.03",
                    textShadow: "0 2px 24px rgba(0,0,0,0.45)",
                  }}
                >
                  Stay. Explore.
                  <br />
                  Experience.
                </h1>

                <div
                  aria-label="Platform highlights"
                  className="flex items-center gap-1.5 text-[#F7F3EC]/95 font-medium whitespace-nowrap overflow-hidden"
                  style={{
                    fontSize: "clamp(9.5px, 2.75vw, 12px)",
                    letterSpacing: "0.005em",
                    textShadow: "0 1px 10px rgba(0,0,0,0.55)",
                  }}
                >
                  <Image
                    src="/images/verified-gold-badge.png"
                    alt=""
                    width={18}
                    height={18}
                    className="w-4 h-4 shrink-0 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]"
                  />
                  <span className="whitespace-nowrap">
                    Verified listings · Trusted connections · Safer bookings
                  </span>
                </div>
              </div>

              {/* Warm ivory pill search trigger */}
              <button
                type="button"
                onClick={() => setMobileSearchExpanded(true)}
                className="w-full h-14 rounded-full bg-[#F5F1EA]/95 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.28)] pl-5 pr-2 flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Search className="w-[18px] h-[18px] text-[#3B332B] shrink-0" />
                  <span className="text-[14px] text-[#3B332B]/90 font-normal truncate">
                    {category === "apartment"
                      ? "Stays"
                      : category === "car"
                      ? "Luxury Cars"
                      : category === "boat"
                      ? "Boats"
                      : "search shortlets cars or boats"}
                    {location ? ` · ${location}` : ""}
                  </span>
                </div>
                <span className="w-10 h-10 rounded-full bg-[#EFE4D1] text-[#3B2A14] flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </motion.div>

            {/* Bottom 3 quick-category warm frosted glass pills */}
            <div className="px-4 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "apartment", label: "Stays", icon: BedDouble },
                  { id: "car", label: "Luxury Cars", icon: Car },
                  { id: "boat", label: "Boats", icon: Ship },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const isSelected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCategory(isSelected ? "all" : item.id);
                      collectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                    className={`min-w-0 min-h-[46px] px-2 rounded-2xl border backdrop-blur-md flex items-center justify-center gap-1.5 text-[11.5px] font-medium tracking-tight whitespace-nowrap transition-colors ${
                      isSelected
                        ? "bg-[#9A6B32]/85 border-[#E2B45E] text-white"
                        : "bg-[#2A221B]/55 border-[#E8D7BC]/45 text-[#F7F3EC] hover:bg-[#2A221B]/75"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? "text-white" : "text-[#E2B45E]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        }
      >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 sm:space-y-7"
            >
              {/* Minimal Headline */}
              <div className="space-y-3 sm:space-y-4">
                <h1
                  className="font-display font-semibold text-white tracking-tight text-balance mx-auto max-w-3xl"
                  style={{
                    fontSize: "clamp(2.25rem, 5.5vw, 4.25rem)",
                    lineHeight: "1.08",
                    textShadow: "0 2px 20px rgba(0,0,0,0.35)",
                  }}
                >
                  Verified Shortlets
                </h1>
                <ul
                  aria-label="Platform highlights"
                  className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2 text-sm sm:text-base font-medium tracking-wide text-white/95 mx-auto max-w-2xl"
                  style={{ textShadow: "0 1px 12px rgba(0,0,0,0.45)" }}
                >
                  {["Verified listings", "Trusted connections", "Safer bookings"].map((label) => (
                    <li key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Image
                        src="/images/verified-gold-badge.png"
                        alt=""
                        width={18}
                        height={18}
                        className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)]"
                      />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Integrated Search Widget - Desktop */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearch();
                }}
                className="hidden sm:block max-w-4xl mx-auto"
              >
                <div className="glass-panel rounded-2xl p-2 flex items-center gap-2">
                  {/* Category Selector */}
                  <div
                    role="tablist"
                    aria-label="Listing categories"
                    className="flex items-center gap-1 border-r border-stone-200 pr-2 shrink-0"
                  >
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "apartment", label: "Apartments" },
                        { id: "car", label: "Cars" },
                        { id: "boat", label: "Boats" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={category === tab.id}
                        onClick={() => setCategory(tab.id)}
                        className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          category === tab.id
                            ? "bg-[#111318] text-white"
                            : "text-stone-600 hover:bg-stone-100 hover:text-[#111318]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Location Input */}
                  <div className="flex-1 min-w-0 px-3 py-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Lekki, Ikoyi, VI..."
                      aria-label="Search area or city"
                      className="w-full text-sm text-[#111318] placeholder:text-stone-400 focus:outline-none bg-transparent"
                    />
                  </div>

                  {/* Search Button */}
                  <button
                    type="submit"
                    className="clay-control px-7 py-2.5 rounded-xl bg-[#9A6B32] hover:bg-[#845926] text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </div>
              </form>

            </motion.div>
      </HeroSlideshow>

      {/* Mobile Search & Filters Sheet */}
      {mobileSearchExpanded && (
        <div
          className="sm:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Search and filters"
        >
          <div className="w-full max-h-[88vh] overflow-y-auto bg-white rounded-t-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <span className="text-sm font-semibold text-[#111318]">
                Search &amp; Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileSearchExpanded(false)}
                aria-label="Close search and filters"
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-[#111318] px-2 py-1.5 rounded-md"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto no-scrollbar">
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
                  onClick={() => setCategory(tab.id)}
                  className={`px-3 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    category === tab.id
                      ? "bg-[#111318] text-white"
                      : "text-stone-600 hover:text-[#111318]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Try “private pool”, “cinema”, “self compound”"
                  aria-label="Search keywords or amenities"
                  className="w-full h-11 pl-10 pr-3 text-base rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
                />
              </div>
              <div className="relative">
                <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Area (Lekki Phase 1, Old Ikoyi, VI)"
                  aria-label="Area or city"
                  className="w-full h-11 pl-10 pr-3 text-base rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
                />
              </div>
              <input
                type="number"
                min={0}
                step={10000}
                value={maxPriceNaira}
                onChange={(e) => setMaxPriceNaira(e.target.value)}
                placeholder="Max rate (₦)"
                aria-label="Maximum rate in Naira"
                className="w-full h-11 px-3.5 text-base font-mono tabular-nums rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:font-sans placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
              />
            </div>

            {(category === "all" || category === "apartment") && (
              <div className="space-y-3 pt-1">
                <button
                  type="button"
                  onClick={() => setMoreFiltersOpen((v) => !v)}
                  className={`inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] w-full text-xs font-medium rounded-lg border transition-colors ${
                    moreFiltersOpen || activeFilterCount > 0
                      ? "border-[#111318] bg-[#111318] text-white"
                      : "border-stone-300 text-[#111318] hover:bg-stone-100"
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  More Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </button>

                {moreFiltersOpen && (
                  <div className="space-y-4 pt-2 border-t border-stone-200">
                    {(Object.keys(groupedCatalogue) as FeatureGroup[]).map((groupKey) => {
                      const items = groupedCatalogue[groupKey];
                      if (!items || items.length === 0) return null;
                      return (
                        <fieldset key={groupKey} className="space-y-2">
                          <legend className="text-xs font-semibold text-[#111318]">
                            {FEATURE_GROUP_LABELS[groupKey]}
                          </legend>
                          <div className="space-y-1.5">
                            {items.map((feat) => (
                              <label
                                key={feat.featureId}
                                className="flex items-center gap-2.5 text-sm text-stone-700"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedFeatureIds.includes(feat.featureId)}
                                  onChange={() => toggleFeature(feat.featureId)}
                                  className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                                />
                                <span>{feat.label}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      );
                    })}
                    <div className="space-y-2 pt-2 border-t border-stone-100">
                      <label className="flex items-center gap-2 text-sm text-stone-700">
                        <input
                          type="checkbox"
                          checked={smokingAllowedOnly}
                          onChange={(e) => setSmokingAllowedOnly(e.target.checked)}
                          className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                        />
                        Smoking explicitly allowed
                      </label>
                      <label className="flex items-center gap-2 text-sm text-stone-700">
                        <input
                          type="checkbox"
                          checked={partyAllowedOnly}
                          onChange={(e) => setPartyAllowedOnly(e.target.checked)}
                          className="w-4 h-4 rounded border-stone-300 text-[#111318]"
                        />
                        Party explicitly allowed
                      </label>
                      <label className="flex items-center gap-2 text-sm text-stone-700">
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
                          htmlFor="sc-mobile-min-capacity"
                          className="block text-xs font-medium text-stone-600 mb-1"
                        >
                          Min. gathering capacity
                        </label>
                        <input
                          id="sc-mobile-min-capacity"
                          type="number"
                          min={1}
                          max={200}
                          value={minGatheringCapacity}
                          onChange={(e) => setMinGatheringCapacity(e.target.value)}
                          placeholder="e.g. 15 guests"
                          className="w-full h-10 px-3 text-sm font-mono tabular-nums rounded-lg border border-stone-200 bg-white text-[#111318]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 h-11 rounded-lg border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="flex-1 h-11 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 transition-colors"
              >
                Show {filteredListings.length} Listing{filteredListings.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Photo-Led Services Strip (WEB-01) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111318] tracking-tight">
              Our Services
            </h2>
            <p className="hidden sm:block text-sm text-stone-600 mt-1">
              Verified stays, chauffeur-driven cars, and lagoon charters.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {[
            {
              cat: "apartment" as const,
              title: "Shortlet Apartments",
              subtitle: `${categoryCounts.apartment} verified stays`,
              image: "/images/service_shortlet_apartments.jpg",
              alt: "Sunlit luxury shortlet apartment living room in Ikoyi overlooking the Lagos lagoon",
            },
            {
              cat: "car" as const,
              title: "Executive Cars",
              subtitle: `${categoryCounts.car} chauffeur-driven`,
              image: "/images/service_executive_cars.jpg",
              alt: "Black chauffeur-driven executive SUV parked outside a modern Victoria Island residence",
            },
            {
              cat: "boat" as const,
              title: "Lagoon Boats & Yachts",
              subtitle: `${categoryCounts.boat} private charters`,
              image: "/images/service_lagoon_yachts.jpg",
              alt: "White private motor yacht cruising across the Lagos lagoon at sunset",
            },
          ].map((item) => {
            const isSelected = category === item.cat;
            return (
              <button
                key={item.cat}
                type="button"
                onClick={() => {
                  setCategory(isSelected ? "all" : item.cat);
                  collectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`group text-left rounded-2xl overflow-hidden border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex flex-col ${
                  isSelected
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-white text-[#111318] border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="relative aspect-[4/3] w-full bg-stone-200 overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex items-center justify-between sm:flex-col sm:items-stretch sm:justify-between gap-3">
                  <div className="space-y-0.5 sm:space-y-1">
                    <h3 className="font-display text-base sm:text-lg font-semibold leading-snug">
                      {item.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isSelected ? "text-stone-300" : "text-stone-600"
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-sm font-medium shrink-0 ${
                      isSelected ? "text-[#D4A259]" : "text-[#9A6B32]"
                    }`}
                  >
                    <span className="hidden sm:inline">Explore</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Curated Collections Visual Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111318] tracking-tight">
              Curated Collections
            </h2>
            <p className="hidden sm:block text-sm text-stone-600 mt-1">
              Handpicked styles tailored to how you stay and unwind.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {[
            {
              title: "Ikoyi Penthouse Suites",
              meta: "Skyline & lagoon views",
              image: "/images/collection_ikoyi_penthouse.jpg",
              alt: "Luxury penthouse bedroom suite overlooking Ikoyi greenery and lagoon at dusk",
              filterKeyword: "",
              filterLocation: "Ikoyi",
            },
            {
              title: "Private Cinema & Lounge",
              meta: "Home theatre & hosting",
              image: "/images/collection_private_cinema.jpg",
              alt: "Modern apartment home cinema room with plush sofa and fluted wood wall",
              filterKeyword: "cinema",
              filterLocation: "",
            },
            {
              title: "Private Pool Villas",
              meta: "Self-compound privacy",
              image: "/images/collection_pool_villa.jpg",
              alt: "Contemporary private pool villa duplex in Lekki Phase 1 Lagos",
              filterKeyword: "pool",
              filterLocation: "",
            },
          ].map((collection) => (
            <button
              key={collection.title}
              type="button"
              onClick={() => {
                setCategory("apartment");
                setKeyword(collection.filterKeyword);
                setLocation(collection.filterLocation);
                collectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="group relative aspect-[4/3] w-full rounded-2xl overflow-hidden text-left bg-[#111318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B32]"
            >
              <Image
                src={collection.image}
                alt={collection.alt}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 space-y-0.5 sm:space-y-1">
                <p className="hidden sm:block text-xs text-white/80">{collection.meta}</p>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-base sm:text-lg font-semibold text-white leading-snug">
                    {collection.title}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-[#D4A259] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Trust Signals Section */}
      <TrustSection />

      {/* 4. Approved Inventory Collection Grid */}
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
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              {filteredListings.length} verified listing{filteredListings.length === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(keyword || location || maxPriceNaira || activeFilterCount > 0 || category !== "all") && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-[#111318] px-2 py-1"
              >
                <X className="w-4 h-4" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Compact Desktop Refine Bar */}
        <div className="hidden sm:block bg-white border border-stone-200/90 rounded-xl p-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="sc-keyword-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Amenity or keyword (pool, cinema...)"
                aria-label="Search keywords or amenities"
                className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
              />
            </div>

            <div className="w-44">
              <input
                id="sc-max-price"
                type="number"
                min={0}
                step={10000}
                value={maxPriceNaira}
                onChange={(e) => setMaxPriceNaira(e.target.value)}
                placeholder="Max rate (₦)"
                aria-label="Maximum rate in Naira"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums rounded-lg border border-stone-200 bg-stone-50/60 text-[#111318] placeholder:font-sans placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#9A6B32] focus:bg-white"
              />
            </div>

            {(category === "all" || category === "apartment") && (
              <button
                type="button"
                onClick={() => setMoreFiltersOpen((v) => !v)}
                className={`inline-flex items-center justify-center gap-2 px-4 h-10 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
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

          {moreFiltersOpen && (category === "all" || category === "apartment") && (
            <div className="pt-4 border-t border-stone-200 space-y-5">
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
                  className="clay-surface clay-card group rounded-2xl overflow-hidden flex flex-col"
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
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                    <div className="space-y-1.5 sm:space-y-2">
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
                        <h3 className="font-display text-base font-semibold text-[#111318] leading-snug line-clamp-2 sm:line-clamp-none group-hover:text-[#9A6B32] transition-colors">
                          {listing.title}
                        </h3>
                      </button>

                      {featureSummary && (
                        <p className="hidden sm:block text-xs text-stone-500 leading-relaxed">
                          {featureSummary}
                        </p>
                      )}

                      <p className="hidden sm:block text-xs text-stone-500">
                        Listed by: {listing.originatorDisplayName}
                        {listing.verifiedPropertyBadge ? " · Verified Property" : ""}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 space-y-2">
                      <p className="text-sm font-semibold text-[#111318] leading-snug">
                        <span className="hidden sm:inline">{shortHeadlinePrefix} — </span>
                        <span className="font-mono tabular-nums">
                          {formatNairaFromKobo(listing.rateKobo)}
                        </span>{" "}
                        <span className="font-normal text-stone-600">{basisLabel}</span>
                        {" — "}
                        <span className="text-emerald-700 font-semibold">Verified ✅</span>
                      </p>

                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[11px] text-stone-500">
                          + ₦30,000 service charge<span className="hidden sm:inline"> / unit</span>
                        </p>

                        <button
                          type="button"
                          onClick={() => onSelectListing(listing, selectedFeatureIds)}
                          className="clay-control px-4 min-h-[42px] sm:min-h-[38px] text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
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
        <div className="clay-surface rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="relative aspect-[4/3] lg:aspect-auto lg:col-span-5 lg:h-full min-h-[280px] bg-stone-200">
            <Image
              src="/images/service_live_inspection.jpg"
              alt="Hospitality coordinator hosting a live video walkthrough of a bright Lagos shortlet apartment"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover object-center"
            />
          </div>

          <div className="lg:col-span-7 p-5 sm:p-10 flex flex-col justify-between divide-y divide-stone-200">
            <div className="pb-4 sm:pb-6 space-y-1">
              <div className="flex items-center gap-2 text-[#9A6B32]">
                <Video className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#111318]">
                  Live Video Tour Before You Pay
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                See the property live with our team before making payment.
              </p>
            </div>

            <div className="py-4 sm:py-6 space-y-1">
              <div className="flex items-center gap-2 text-[#9A6B32]">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#111318]">
                  Verified &amp; Double-Booking Protected
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Confirmed dates lock instantly; exact addresses are shared after booking.
              </p>
            </div>

            <div className="pt-4 sm:pt-6 space-y-1">
              <div className="flex items-center gap-2 text-[#9A6B32]">
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#111318]">
                  Partner With Us
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Verified placement and photo protection for agents and owners.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
