"use client";

import React, { useMemo, useState } from "react";
import {
  Heart,
  Receipt,
  Video,
  Star,
  CheckCircle2,
  Shield,
  ArrowRight,
  ExternalLink,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import {
  computeScheduledCheckInIso,
  isInsideIssueReportingWindow,
} from "@/lib/domain/escrow-wallet";
import { formatAfricaLagos, formatNairaFromKobo } from "@/lib/domain/pricing";
import { toCustomerBookingView } from "@/lib/domain/privacy";
import type { PublicListing, SupportIssue } from "@/lib/types";
import { GlassCard, GlassButton, GlassInput } from "@/components/ui/GlassCard";
import ReviewForm from "@/components/reviews/ReviewForm";

interface CustomerBookingsViewProps {
  mode: "saved" | "bookings";
  onOpenListing: (listing: PublicListing) => void;
}

export function CustomerBookingsView({
  mode,
  onOpenListing,
}: CustomerBookingsViewProps) {
  const {
    publicListings,
    guestSavedIds,
    verifiedSavedIds,
    toggleGuestSave,
    mergeGuestSavesIntoVerifiedProfile,
    customerSession,
    setCustomerSession,
    bookings,
    inspections,
    reviews,
    supportIssues,
    submitApartmentReview,
    reportCustomerBookingIssue,
    notify,
  } = useMarketplace();

  // Apartment review form state (REV-01)
  const [reviewingBookingRef, setReviewingBookingRef] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");

  // 6-hour post-check-in issue reporting state
  const [reportingBookingRef, setReportingBookingRef] = useState<string | null>(null);
  const [issueSummaryDraft, setIssueSummaryDraft] = useState("");
  const [issueSeverityDraft, setIssueSeverityDraft] = useState<SupportIssue["severity"]>("high");

  const savedListingObjects = useMemo(() => {
    const activeIds = customerSession
      ? Array.from(new Set([...verifiedSavedIds, ...guestSavedIds]))
      : guestSavedIds;
    return publicListings.filter((l) => activeIds.includes(l.listingId));
  }, [customerSession, guestSavedIds, publicListings, verifiedSavedIds]);

  const myVerifiedBookings = useMemo(() => {
    // Show all bookings without authentication requirement
    return bookings.map((b) => toCustomerBookingView(b));
  }, [bookings]);

  const myInspections = useMemo(() => {
    if (!customerSession) return [];
    const normalized = customerSession.contact.trim().toLowerCase();
    return inspections.filter(
      (i) => i.customerContact.trim().toLowerCase() === normalized
    );
  }, [customerSession, inspections]);

  const handleSubmitReview = (e: React.FormEvent, bookingRef: string, listingId: string) => {
    e.preventDefault();
    const res = submitApartmentReview({
      bookingRef,
      listingId,
      authorDisplayName: customerSession?.contact.split("@")[0] ?? "Verified Guest",
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!res.ok) {
      notify(res.error ?? "Unable to submit review.");
      return;
    }
    setReviewingBookingRef(null);
    setReviewComment("");
    setReviewRating(5);
  };

  const handleReportIssue = (e: React.FormEvent, bookingRef: string) => {
    e.preventDefault();
    const res = reportCustomerBookingIssue({
      bookingRef,
      summary: issueSummaryDraft,
      severity: issueSeverityDraft,
    });
    if (!res.ok) {
      notify(res.error ?? "Unable to submit booking issue.");
      return;
    }
    setReportingBookingRef(null);
    setIssueSummaryDraft("");
    setIssueSeverityDraft("high");
  };

  if (mode === "saved") {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#111318]">
              Saved
            </h1>
          </div>
          {customerSession && guestSavedIds.length > 0 && (
            <GlassButton
              type="button"
              onClick={mergeGuestSavesIntoVerifiedProfile}
            >
              Merge {guestSavedIds.length}
            </GlassButton>
          )}
        </div>

        {savedListingObjects.length === 0 ? (
          <GlassCard variant="widget" className="p-12 text-center space-y-3">
            <Heart className="w-7 h-7 text-stone-400 mx-auto" />
            <h2 className="font-display text-lg font-semibold text-[#111318]">
              No saves
            </h2>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedListingObjects.map((listing) => (
              <GlassCard
                key={listing.listingId}
                variant="listing"
                float
                className="overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-stone-200">
                  <button
                    type="button"
                    onClick={() => onOpenListing(listing)}
                    className="w-full h-full block text-left focus-visible:outline-none"
                  >
                    <img
                      src={listing.watermarkedPhotos[0]}
                      alt={listing.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove saved listing"
                    onClick={() => toggleGuestSave(listing.listingId)}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white flex items-center justify-center shadow"
                  >
                    <Heart className="w-4 h-4 fill-red-600 text-red-600" />
                  </button>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-xs text-stone-500">
                      {listing.category} · {listing.area}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenListing(listing)}
                      className="text-left block w-full"
                    >
                      <h3 className="font-display text-base font-semibold text-[#111318] mt-1 hover:text-[#9A6B32] transition-colors">
                        {listing.title}
                      </h3>
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#111318]">
                      {formatNairaFromKobo(listing.rateKobo)}{" "}
                      <span className="font-sans text-xs font-normal text-stone-500">
                        {listing.category === "apartment"
                          ? "/ night"
                          : listing.category === "car"
                          ? "/ day"
                          : "/ hour"}
                      </span>{" "}
                      <span className="font-sans text-xs text-emerald-700">· Verified</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenListing(listing)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6B32] hover:underline"
                    >
                      View <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>
    );
  }

  // My Bookings Dashboard - Show all bookings without authentication
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#111318]">
            Bookings
          </h1>
        </div>
      </div>

      {/* Consent Merge Banner for Device Guest Saves (CUST-03) */}
      {guestSavedIds.length > 0 && (
            <GlassCard variant="widget" className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-[#9A6B32] shrink-0" />
                <p className="text-sm text-stone-700">
                  <strong>{guestSavedIds.length}</strong> local saves
                </p>
              </div>
              <GlassButton
                type="button"
                onClick={mergeGuestSavesIntoVerifiedProfile}
              >
                Merge
              </GlassButton>
            </GlassCard>
          )}

          {/* Bookings & Receipts List */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#111318]">
              Bookings ({myVerifiedBookings.length})
            </h2>

            {myVerifiedBookings.length === 0 ? (
              <GlassCard variant="widget" className="p-8 text-sm text-stone-600">
                No bookings
              </GlassCard>
            ) : (
              <div className="space-y-4">
                {myVerifiedBookings.map((bk) => {
                  const alreadyReviewed = reviews.some((r) => r.bookingRef === bk.bookingRef);
                  const eligibleForReview = bk.status === "completed" && !alreadyReviewed;

                  return (
                    <GlassCard
                      key={bk.bookingRef}
                      variant="widget"
                      float
                      className="p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                        <div>
                          <p className="text-xs font-mono text-stone-500">
                            {bk.bookingRef} · {bk.category.toUpperCase()} · Status:{" "}
                            <span className="text-[#111318] font-semibold">
                              {bk.status.replace(/_/g, " ")}
                            </span>
                          </p>
                          <h3 className="font-display text-lg font-semibold text-[#111318] mt-1">
                            {bk.listingTitle}
                          </h3>
                          <p className="text-xs text-stone-600 mt-1">
                            {formatAfricaLagos(bk.startIso)} → {formatAfricaLagos(bk.endIso)} (WAT)
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono tabular-nums text-lg font-semibold text-[#111318]">
                            {formatNairaFromKobo(bk.customerTotalKobo)}
                          </p>
                          <p className="text-xs text-emerald-800 inline-flex items-center gap-1">
                            <Receipt className="w-3.5 h-3.5" />
                            {bk.paymentVerified
                              ? `${bk.paymentReference}`
                              : "Pending"}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <p className="text-stone-500">Rental</p>
                          <p className="font-mono tabular-nums font-semibold text-[#111318] mt-0.5">
                            {formatNairaFromKobo(bk.rentalPrincipalKobo)}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-500">Service</p>
                          <p className="font-mono tabular-nums font-semibold text-[#111318] mt-0.5">
                            {formatNairaFromKobo(bk.serviceChargeKobo)}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-500">Deposit</p>
                          <p className="font-mono tabular-nums font-semibold text-[#111318] mt-0.5">
                            {formatNairaFromKobo(bk.cautionFeeKobo)}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-500">Refund Status</p>
                          <p className="font-semibold text-[#111318] mt-0.5 capitalize">
                            {bk.cautionDepositStatus.replace(/_/g, " ")}
                            {bk.cautionRefundRef ? ` (${bk.cautionRefundRef})` : ""}
                          </p>
                        </div>
                      </div>

                      {/* 2:00 PM WAT Automatic Check-In & 6-Hour Issue-Reporting Window */}
                      {bk.paymentVerified && bk.status !== "cancelled" && (() => {
                        const scheduledCheckInIso = computeScheduledCheckInIso(
                          bk.startIso,
                          bk.category
                        );
                        const insideWindow = isInsideIssueReportingWindow(bk);
                        const bookingIssues = supportIssues.filter(
                          (iss) => iss.bookingRef === bk.bookingRef
                        );
                        const windowClosed =
                          Boolean(bk.issueWindowClosesAtIso) &&
                          Date.now() >= Date.parse(bk.issueWindowClosesAtIso!);
                        const canCustomerReport =
                          !windowClosed && bk.status !== "refunded_disputed";

                        return (
                          <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-[#111318] font-medium">
                                <Clock className="w-4 h-4 text-[#9A6B32]" />
                                <span>
                                  {bk.checkedInAtIso
                                    ? `Checked in at ${formatAfricaLagos(bk.checkedInAtIso)} WAT${
                                        bk.autoCheckedIn ? " (Automatic 2:00 PM WAT)" : ""
                                      }`
                                    : `Automatic Check-In at 2:00 PM WAT (${formatAfricaLagos(scheduledCheckInIso)} WAT)`}
                                </span>
                              </div>
                              <span
                                className={`font-semibold ${
                                  bookingIssues.some((i) => i.status !== "closed")
                                    ? "text-rose-700"
                                    : insideWindow
                                    ? "text-amber-800"
                                    : "text-stone-600"
                                }`}
                              >
                                {bookingIssues.some((i) => i.status !== "closed")
                                  ? "Issue Logged — Escrow Held"
                                  : bk.issueWindowClosesAtIso
                                  ? windowClosed
                                    ? "6-Hour Issue Window Closed"
                                    : `6h Issue Window Closes ${formatAfricaLagos(bk.issueWindowClosesAtIso)} WAT`
                                  : "6h Issue Window Opens at Check-In"}
                              </span>
                            </div>

                            {bookingIssues.length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                {bookingIssues.map((iss) => (
                                  <div
                                    key={iss.issueId}
                                    className="px-3 py-2 rounded-lg bg-white border border-stone-200 flex flex-wrap items-center justify-between gap-2"
                                  >
                                    <span className="text-stone-700">
                                      <strong className="font-mono">{iss.issueId}:</strong> {iss.summary}
                                    </span>
                                    <span className="capitalize font-semibold text-[#9A6B32]">
                                      {iss.status}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {canCustomerReport && (
                              reportingBookingRef === bk.bookingRef ? (
                                <form
                                  onSubmit={(e) => handleReportIssue(e, bk.bookingRef)}
                                  className="space-y-2.5 pt-2 border-t border-stone-200"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="font-semibold text-[#111318]">
                                      Report Check-In or Property Issue (Freezes Partner Payout)
                                    </label>
                                    <select
                                      value={issueSeverityDraft}
                                      onChange={(e) =>
                                        setIssueSeverityDraft(
                                          e.target.value as SupportIssue["severity"]
                                        )
                                      }
                                      className="px-2.5 py-1 bg-white border-2 border-stone-300 rounded-lg text-xs text-[#111318] focus:ring-2 focus:ring-[#9A6B32] focus:border-[#9A6B32]"
                                    >
                                      <option value="high">High Severity</option>
                                      <option value="medium">Medium Severity</option>
                                      <option value="low">Low Severity</option>
                                    </select>
                                  </div>
                                  <textarea
                                    required
                                    minLength={5}
                                    rows={2}
                                    value={issueSummaryDraft}
                                    onChange={(e) => setIssueSummaryDraft(e.target.value)}
                                    placeholder="Describe any mismatch, access delay, or maintenance defect..."
                                    className="w-full p-2.5 rounded-lg border-2 border-stone-300 bg-white text-xs text-[#111318] focus:ring-2 focus:ring-[#9A6B32] focus:border-[#9A6B32]"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <GlassButton
                                      type="button"
                                      onClick={() => setReportingBookingRef(null)}
                                    >
                                      Cancel
                                    </GlassButton>
                                    <GlassButton
                                      type="submit"
                                      variant="primary"
                                      className="bg-rose-700"
                                    >
                                      Submit &amp; Freeze Payout
                                    </GlassButton>
                                  </div>
                                </form>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReportingBookingRef(bk.bookingRef);
                                    setIssueSummaryDraft("");
                                  }}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Report Check-In / Stay Issue (6h Escrow Protection)
                                </button>
                              )
                            )}
                          </div>
                        );
                      })()}

                      {/* Review Form - All Categories */}
                      {eligibleForReview && (
                        <div className="pt-3 border-t border-stone-100">
                          {reviewingBookingRef === bk.bookingRef ? (
                            <div className="space-y-3">
                              <ReviewForm
                                bookingId={bk.bookingRef}
                                listingId={bk.listingId}
                                listingCategory={bk.category as 'apartment' | 'car' | 'boat'}
                                listingTitle={bk.listingTitle}
                                onSuccess={() => {
                                  setReviewingBookingRef(null);
                                  notify("Review submitted successfully! It will be visible after admin approval.");
                                }}
                                onCancel={() => setReviewingBookingRef(null)}
                              />
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReviewingBookingRef(bk.bookingRef)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6B32] hover:underline"
                            >
                              <Star className="w-4 h-4" />
                              Leave a Review
                            </button>
                          )}
                        </div>
                      )}

                      {alreadyReviewed && (
                        <p className="text-xs text-emerald-800 inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Review submitted for this booking.
                        </p>
                      )}
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Inspection Requests & Meeting Links (CUST-03) */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#111318]">
              Live Video Inspections ({myInspections.length})
            </h2>
            {myInspections.length === 0 ? (
              <p className="text-sm text-stone-600">
                No scheduled inspections.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myInspections.map((insp) => (
                  <div
                    key={insp.inspectionRef}
                    className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="font-mono">{insp.inspectionRef}</span>
                      <span className="font-semibold text-[#111318] capitalize">
                        {insp.status}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#111318]">
                      {insp.listingTitle}
                    </h3>
                    <p className="text-xs text-stone-600">
                      Scheduled:{" "}
                      {formatAfricaLagos(insp.scheduledAtIso ?? insp.requestedSlotIso)} (WAT)
                    </p>
                    {insp.meetingUrl ? (
                      <a
                        href={insp.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6B32] hover:underline"
                      >
                        <Video className="w-4 h-4" />
                        Join External Video Inspection
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <p className="text-xs text-stone-500">
                        Admin is coordinating your external video meeting link.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
    </div>
  );
}
