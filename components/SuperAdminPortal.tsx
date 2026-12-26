"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import ViolationsPanel from "@/components/admin/ViolationsPanel";
import CompensationPanel from "@/components/admin/CompensationPanel";
import DisputesPanel from "@/components/admin/DisputesPanel";
import { FAQManagement } from "@/components/admin/FAQManagement";
import ReviewModeration from "@/components/admin/ReviewModeration";
import UserRoleManagement from "@/components/admin/UserRoleManagement";
import { PartnerApplicationsQueue } from "@/components/admin/PartnerApplicationsQueue";
import {
  canReleasePartnerPayout,
  computeScheduledCheckInIso,
  resolveBookingPayoutState,
} from "@/lib/domain/escrow-wallet";
import { formatAfricaLagos, formatNairaFromKobo } from "@/lib/domain/pricing";
import type { FeatureGroup, LedgerEntry } from "@/lib/types";
import { GlassCard, GlassButton, GlassInput } from "@/components/ui/GlassCard";

type SuperTab = "approvals" | "staff" | "users" | "finance" | "catalogue" | "audit" | "violations" | "compensation" | "disputes" | "faqs" | "reviews";

export function SuperAdminPortal({ sessionToken = "" }: { sessionToken?: string } = {}) {
  const {
    partnerProfiles,
    privateListings,
    tickets,
    staffAccounts,
    bookings,
    ledgerEntries,
    supportIssues,
    featureCatalogue,
    auditLogs,
    systemConfig,
    reviewPartnerProfile,
    reviewListingSubmission,
    resolveOwnershipClaim,
    assignTicket,
    updateStaffStatus,
    addOperationalAdmin,
    approveCautionRefund,
    markLedgerSettled,
    runAutoCheckInCycle,
    releasePartnerPayout,
    upsertFeatureCatalogueItem,
    toggleFeatureActive,
    updateSystemConfig,
    notify,
  } = useMarketplace();

  const [tab, setTab] = useState<SuperTab>("approvals");
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [refundRefs, setRefundRefs] = useState<Record<string, string>>({});
  const [reconciliationResult, setReconciliationResult] = useState<string | null>(null);
  const [reconciling, setReconciling] = useState(false);

  // Feature catalogue editor state
  const [featId, setFeatId] = useState("");
  const [featLabel, setFeatLabel] = useState("");
  const [featGroup, setFeatGroup] = useState<FeatureGroup>("entertainment");
  const [featSynonyms, setFeatSynonyms] = useState("");

  // System config form state
  const [adminCapInput, setAdminCapInput] = useState(String(systemConfig.operationalAdminCap));
  const [carCutoffInput, setCarCutoffInput] = useState(String(systemConfig.carPartialDayCutoffHours));
  const [retentionInput, setRetentionInput] = useState(String(systemConfig.identityDocRetentionDays));
  const [whatsappInput, setWhatsappInput] = useState(systemConfig.officialWhatsAppNumber);

  const activeOpsAdmins = useMemo(
    () => staffAccounts.filter((s) => s.role === "operational_admin" && s.status === "active"),
    [staffAccounts]
  );

  // Separated Financial & Escrow Totals (FIN-02)
  const ledgerSummary = useMemo(() => {
    const sums = {
      collected: 0,
      pending: 0,
      payable: 0,
      paid: 0,
      escrowPendingPrincipal: 0,
      escrowHeldDispute: 0,
      escrowReadyRelease: 0,
      cautionLiability: 0,
      adminAllocation: 0,
      founderAllocation: 0,
      adsOpsAllocation: 0,
    };
    for (const e of ledgerEntries) {
      if (e.settlementStatus === "collected") sums.collected += e.amountKobo;
      if (e.settlementStatus === "pending") sums.pending += e.amountKobo;
      if (e.settlementStatus === "payable") sums.payable += e.amountKobo;
      if (e.settlementStatus === "paid") sums.paid += e.amountKobo;
      if (e.category === "caution_deposit_liability") sums.cautionLiability += e.amountKobo;
      if (e.category === "coordinating_admin_allocation") sums.adminAllocation += e.amountKobo;
      if (e.category === "founder_allocation") sums.founderAllocation += e.amountKobo;
      if (e.category === "ads_ops_allocation") sums.adsOpsAllocation += e.amountKobo;
    }
    for (const b of bookings) {
      if (!b.paymentVerified || b.status === "cancelled") continue;
      const pState = resolveBookingPayoutState({ booking: b, supportIssues });
      if (pState === "held_dispute") sums.escrowHeldDispute += b.rentalPrincipalKobo;
      else if (pState === "ready_for_payout") sums.escrowReadyRelease += b.rentalPrincipalKobo;
      else if (pState === "pending") sums.escrowPendingPrincipal += b.rentalPrincipalKobo;
    }
    return sums;
  }, [bookings, ledgerEntries, supportIssues]);

  const handleRunReconciliation = async () => {
    setReconciling(true);
    setReconciliationResult(null);
    try {
      const res = await fetch("/api/paystack/webhook", { method: "GET" });
      const json = (await res.json()) as {
        checkedAt?: string;
        verifiedCount?: number;
        discrepancies?: unknown[];
      };
      setReconciliationResult(
        `Reconciliation completed at ${formatAfricaLagos(json.checkedAt ?? new Date().toISOString())}: ${json.verifiedCount ?? 0} Paystack transaction(s) checked, ${json.discrepancies?.length ?? 0} discrepancy(ies) found.`
      );
      notify("Daily Paystack reconciliation job completed.");
    } catch {
      setReconciliationResult("Could not reach reconciliation endpoint.");
    } finally {
      setReconciling(false);
    }
  };

  const handleAddFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featId.trim() || !featLabel.trim()) return;
    upsertFeatureCatalogueItem({
      featureId: featId.trim().toLowerCase().replace(/\s+/g, "_"),
      label: featLabel.trim(),
      group: featGroup,
      active: true,
      synonyms: featSynonyms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      sortOrder: featureCatalogue.length + 1,
    });
    setFeatId("");
    setFeatLabel("");
    setFeatSynonyms("");
  };

  return (
    <div className="space-y-8">
      {/* Super Admin Governance Banner */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9A6B32]">
            Super Admin
          </p>
          <h3 className="font-display text-xl font-bold text-[#111318] mt-0.5">
            Governance Console
          </h3>
        </div>
        <div className="text-xs font-mono text-stone-600 tabular-nums shrink-0">
          Ops Admins: {activeOpsAdmins.length}/{systemConfig.operationalAdminCap} · Audit Entries: {auditLogs.length}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        {(
          [
            { id: "approvals", label: "Approvals" },
            { id: "staff", label: "Staff" },
            { id: "users", label: "Users" },
            { id: "finance", label: "Finance" },
            { id: "violations", label: "Violations" },
            { id: "compensation", label: "Compensation" },
            { id: "disputes", label: "Disputes" },
            { id: "faqs", label: "FAQs" },
            { id: "reviews", label: "Reviews" },
            { id: "catalogue", label: "Catalogue" },
            { id: "audit", label: `Audit (${auditLogs.length})` },
          ] as Array<{ id: SuperTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 min-h-[44px] sm:min-h-[38px] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              tab === item.id
                ? "bg-[#111318] text-white"
                : "bg-white text-[#111318] border-2 border-stone-300 hover:bg-stone-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Partner KYC Queue & Pending Listings + Duplicate/Owner Claims */}
      {tab === "approvals" && (
        <div className="space-y-8">
          {/* Partner Applications (New Sign-up Flow) */}
          <PartnerApplicationsQueue />

          {/* Partner KYC Queue */}
          <div className="space-y-3">
            <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#9A6B32]" />
              KYC Queue ({partnerProfiles.length})
            </h4>
            <div className="space-y-3">
              {partnerProfiles.map((p) => (
                <GlassCard
                  key={p.ownerUid}
                  variant="widget"
                  float
                  className="p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-stone-500">
                        {p.ownerUid} · <span className="capitalize">{p.partnerType}</span> · OTP Channel:{" "}
                        {p.channelVerified ? "Verified" : "Unverified"}
                      </p>
                      <h5 className="font-display font-bold text-[#111318] mt-0.5">
                        {p.legalName}{" "}
                        {p.agencyName ? <span className="text-stone-500 font-normal">({p.agencyName})</span> : null}
                      </h5>
                      <p className="text-xs text-stone-600">
                        {p.email} · {p.phone}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        p.verificationStatus === "approved"
                          ? "text-emerald-700"
                          : p.verificationStatus === "suspended" || p.verificationStatus === "rejected"
                          ? "text-rose-700"
                          : "text-amber-700"
                      }`}
                    >
                      {p.verificationStatus.replace(/_/g, " ")}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-stone-600 bg-[#F8F7F4] px-3 py-2 rounded-lg border border-stone-200">
                    Super Admin Private ID Ref ({p.idType.replace(/_/g, " ")}): {p.privateIdDocRef}
                  </p>
                  <p className="text-xs font-mono text-stone-700 bg-[#F8F7F4] px-3 py-2 rounded-lg border border-stone-200 flex flex-wrap items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-[#9A6B32]" />
                    <span>
                      Compulsory Bank: {p.bankDetails.bankName} ({p.bankDetails.bankCode}) ·{" "}
                      {p.bankDetails.accountNumber} · {p.bankDetails.accountName}
                    </span>
                    {p.paystackRecipientCode && (
                      <span className="text-emerald-700">· Recipient: {p.paystackRecipientCode}</span>
                    )}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <GlassInput
                      type="text"
                      placeholder="Audit note / decision reason..."
                      value={decisionNotes[p.ownerUid] ?? ""}
                      onChange={(e) =>
                        setDecisionNotes((prev) => ({ ...prev, [p.ownerUid]: e.target.value }))
                      }
                      className="flex-1 min-w-[200px]"
                    />
                    <GlassButton
                      type="button"
                      variant="primary"
                      onClick={() =>
                        reviewPartnerProfile(
                          p.ownerUid,
                          "approved",
                          decisionNotes[p.ownerUid] || "Manual ID document review passed."
                        )
                      }
                    >
                      Approve
                    </GlassButton>
                    <GlassButton
                      type="button"
                      onClick={() =>
                        reviewPartnerProfile(
                          p.ownerUid,
                          "more_info_requested",
                          decisionNotes[p.ownerUid] || "Requesting clearer government ID image."
                        )
                      }
                    >
                      Request More Info
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() =>
                        reviewPartnerProfile(
                          p.ownerUid,
                          "suspended",
                          decisionNotes[p.ownerUid] || "Suspended pending compliance review."
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border-2 border-rose-400 text-rose-800 hover:bg-rose-50"
                    >
                      Suspend
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* Listings Approval, Duplicate Screening & Owner Claims */}
          <div className="space-y-3">
            <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#9A6B32]" />
              Listings ({privateListings.length})
            </h4>
            <div className="space-y-3">
              {privateListings.map((item) => (
                <GlassCard
                  key={item.listingId}
                  variant="widget"
                  float
                  className="p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-stone-500">
                        {item.listingId} · <span className="capitalize">{item.category}</span> · By{" "}
                        {item.originatorDisplayName}
                      </p>
                      <h5 className="font-display font-bold text-[#111318] mt-0.5">{item.title}</h5>
                      <p className="text-xs text-stone-600">
                        {item.area}, {item.city} · Rate: {formatNairaFromKobo(item.rateKobo)} · Verified Badge:{" "}
                        <strong>{item.verifiedPropertyBadge ? "Yes" : "No"}</strong>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        item.status === "approved"
                          ? "text-emerald-700"
                          : item.status === "pending_review"
                          ? "text-amber-700"
                          : "text-rose-700"
                      }`}
                    >
                      {item.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  {item.duplicateFlagIds.length > 0 && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-950">
                      <strong>Duplicate Screening Alert (PART-02):</strong> Possible overlap with{" "}
                      <span className="font-mono">{item.duplicateFlagIds.join(", ")}</span>. Verify authority evidence before approving.
                    </div>
                  )}

                  {/* Super Admin Exclusive Private Owner Contact */}
                  <div className="text-xs bg-[#F8F7F4] border border-stone-200 rounded-lg px-3 py-2 text-stone-700 space-y-0.5">
                    <p>
                      Exact Building: <span className="font-mono">{item.exactBuildingNumber ?? "Not disclosed"}</span> · Manager Phone:{" "}
                      <span className="font-mono">{item.propertyManagerPhone ?? "Not disclosed"}</span>
                    </p>
                    <p>
                      Legal Owner Private Contact (Super Admin Only):{" "}
                      <span className="font-mono">
                        {item.legalOwnerPrivateContact
                          ? `${item.legalOwnerPrivateContact.name} · ${item.legalOwnerPrivateContact.phone}`
                          : "None on file"}
                      </span>
                    </p>
                  </div>

                  {/* Media Preview Section */}
                  <div className="space-y-2">
                    <h6 className="text-xs font-semibold text-[#111318]">Media Preview</h6>
                    
                    {/* Photos */}
                    {item.watermarkedPhotos.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-stone-600">{item.watermarkedPhotos.length} Photo(s)</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                          {item.watermarkedPhotos.slice(0, 12).map((photoUrl, idx) => (
                            <a
                              key={idx}
                              href={photoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="aspect-square rounded-lg overflow-hidden bg-stone-100 border border-stone-200 hover:ring-2 hover:ring-blue-500 transition-all"
                            >
                              <img
                                src={photoUrl}
                                alt={`${item.title} - Photo ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                        {item.watermarkedPhotos.length > 12 && (
                          <p className="text-xs text-stone-500 italic">
                            +{item.watermarkedPhotos.length - 12} more photos
                          </p>
                        )}
                      </div>
                    )}

                    {/* Video */}
                    {item.watermarkedVideoUrl && (
                      <div className="space-y-1">
                        <p className="text-xs text-stone-600">Video</p>
                        <div className="rounded-lg overflow-hidden bg-black aspect-video max-w-md">
                          <video
                            src={item.watermarkedVideoUrl}
                            controls
                            className="w-full h-full"
                            preload="metadata"
                          >
                            Your browser does not support video playback.
                          </video>
                        </div>
                      </div>
                    )}

                    {item.watermarkedPhotos.length === 0 && !item.watermarkedVideoUrl && (
                      <p className="text-xs text-stone-500 italic">No media uploaded yet</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <GlassInput
                      type="text"
                      placeholder="Audit reason..."
                      value={decisionNotes[item.listingId] ?? ""}
                      onChange={(e) =>
                        setDecisionNotes((prev) => ({ ...prev, [item.listingId]: e.target.value }))
                      }
                      className="flex-1 min-w-[180px]"
                    />
                    <GlassButton
                      type="button"
                      variant="primary"
                      onClick={() =>
                        reviewListingSubmission(
                          item.listingId,
                          "approved",
                          decisionNotes[item.listingId] || "Approved for public marketplace."
                        )
                      }
                    >
                      Approve Public
                    </GlassButton>
                    <GlassButton
                      type="button"
                      onClick={() =>
                        reviewListingSubmission(
                          item.listingId,
                          item.status,
                          decisionNotes[item.listingId] || "Toggled Verified Property Badge after authority check.",
                          !item.verifiedPropertyBadge
                        )
                      }
                      className="inline-flex items-center gap-1"
                    >
                      <Award className="w-3.5 h-3.5" />
                      {item.verifiedPropertyBadge ? "Revoke Badge" : "Grant Verified Badge"}
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() =>
                        reviewListingSubmission(
                          item.listingId,
                          "rejected",
                          decisionNotes[item.listingId] || "Rejected during compliance review."
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border-2 border-rose-400 text-rose-800 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                    {item.duplicateFlagIds.length > 0 && (
                      <GlassButton
                        type="button"
                        onClick={() =>
                          resolveOwnershipClaim(
                            item.listingId,
                            "verified_owner_assigned",
                            decisionNotes[item.listingId] || "Verified owner claim resolved after documentation review."
                          )
                        }
                      >
                        Resolve Owner Claim
                      </GlassButton>
                    )}
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Tickets Assignment & Operational Admin Staff Management (ADM-01, ADM-02) */}
      {tab === "staff" && (
        <div className="space-y-8">
          {/* Operational Admin Staff Cap & Controls */}
          <GlassCard variant="3d" className="p-5 space-y-4 glass-glow">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#9A6B32]" />
                Operational Admin Roster ({activeOpsAdmins.length} / {systemConfig.operationalAdminCap} Active Cap)
              </h4>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={systemConfig.roundRobinEnabled}
                  onChange={(e) =>
                    updateSystemConfig(
                      { roundRobinEnabled: e.target.checked },
                      `Round-robin enquiry routing set to ${e.target.checked}`
                    )
                  }
                  className="accent-[#111318]"
                />
                Enable Automatic Round-Robin Assignment
              </label>
            </div>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg">
              {staffAccounts.map((st) => (
                <div
                  key={st.uid}
                  className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#111318]">
                      {st.displayName}{" "}
                      <span className="font-normal text-stone-500">({st.email})</span>
                    </p>
                    <p className="text-stone-500 mt-0.5 capitalize">
                      Role: {st.role.replace(/_/g, " ")} · MFA: {st.mfaEnforced ? "Enforced" : "Pending"} · Status:{" "}
                      <strong className={st.status === "active" ? "text-emerald-700" : "text-rose-700"}>
                        {st.status}
                      </strong>
                    </p>
                  </div>
                  {st.role === "operational_admin" && (
                    <div className="flex items-center gap-2">
                      {st.status === "active" ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateStaffStatus(st.uid, "suspended", "Suspended by Super Admin.")
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 text-rose-700"
                        >
                          Suspend Immediately
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            updateStaffStatus(st.uid, "active", "Reactivated by Super Admin.")
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#111318] text-white"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAdminName.trim() || !newAdminEmail.trim()) return;
                const res = addOperationalAdmin(newAdminName.trim(), newAdminEmail.trim());
                if (res.ok) {
                  setNewAdminName("");
                  setNewAdminEmail("");
                }
              }}
              className="flex flex-wrap items-center gap-3 pt-2"
            >
              <GlassInput
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="New Operational Admin Name"
                className="flex-1 min-w-[180px]"
              />
              <GlassInput
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="staff@shortletconnect.internal"
                className="flex-1 min-w-[200px]"
              />
              <GlassButton
                type="submit"
                variant="primary"
              >
                Add Operational Admin
              </GlassButton>
            </form>
          </GlassCard>

          {/* Ticket Reassignment Table */}
          <GlassCard variant="widget" className="p-5 space-y-3">
            <h4 className="font-display text-base font-bold text-[#111318]">
              WhatsApp Enquiry Ticket Assignment ({tickets.length})
            </h4>
            <div className="divide-y divide-stone-100">
              {tickets.map((t) => (
                <div
                  key={t.ticketRef}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-[#111318]">
                      {t.ticketRef} · {t.customerName} ({t.listingId ?? "Unlinked"})
                    </p>
                    <p className="text-stone-600 line-clamp-1 mt-0.5">{t.lastMessageText}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={t.assignedAdminUid ?? ""}
                      onChange={(e) => {
                        if (e.target.value) {
                          assignTicket(
                            t.ticketRef,
                            e.target.value,
                            "Manual Super Admin ticket routing."
                          );
                        }
                      }}
                      className="px-2.5 py-1.5 text-xs bg-white border-2 border-stone-300 rounded-lg text-[#111318] focus:ring-2 focus:ring-[#9A6B32] focus:border-[#9A6B32]"
                    >
                      <option value="">Unassigned</option>
                      {activeOpsAdmins.map((a) => (
                        <option key={a.uid} value={a.uid}>
                          {a.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 2.5: User Role Management */}
      {tab === "users" && (
        <UserRoleManagement sessionToken={sessionToken} />
      )}

      {/* TAB 3: Separated Financial Ledger, Reconciliation & Caution Refunds (FIN-01..04) */}
      {tab === "finance" && (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <GlassCard variant="stat" className="p-4">
              <p className="text-xs text-stone-500">Pending in Paystack Escrow</p>
              <p className="font-mono text-xl font-bold text-[#9A6B32] mt-1 tabular-nums">
                {formatNairaFromKobo(ledgerSummary.escrowPendingPrincipal)}
              </p>
              <p className="text-[11px] text-rose-700 font-mono mt-0.5 tabular-nums">
                Dispute Frozen: {formatNairaFromKobo(ledgerSummary.escrowHeldDispute)}
              </p>
            </GlassCard>
            <GlassCard variant="stat" className="p-4">
              <p className="text-xs text-stone-500">Ready for Transfer Release</p>
              <p className="font-mono text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                {formatNairaFromKobo(ledgerSummary.escrowReadyRelease)}
              </p>
              <p className="text-[11px] text-stone-500 font-mono mt-0.5 tabular-nums">
                Paid Out: {formatNairaFromKobo(ledgerSummary.paid)}
              </p>
            </GlassCard>
            <GlassCard variant="stat" className="p-4">
              <p className="text-xs text-stone-500">Caution Liability (Non-Revenue)</p>
              <p className="font-mono text-xl font-bold text-[#111318] mt-1 tabular-nums">
                {formatNairaFromKobo(ledgerSummary.cautionLiability)}
              </p>
            </GlassCard>
            <GlassCard variant="stat" className="p-4">
              <p className="text-xs text-stone-500">Internal ₦10k/₦10k/₦10k Split</p>
              <p className="font-mono text-xs text-[#111318] mt-1.5 tabular-nums space-y-0.5">
                <span className="block">Admin: {formatNairaFromKobo(ledgerSummary.adminAllocation)}</span>
                <span className="block">Founder: {formatNairaFromKobo(ledgerSummary.founderAllocation)}</span>
                <span className="block">Ads/Ops: {formatNairaFromKobo(ledgerSummary.adsOpsAllocation)}</span>
              </p>
            </GlassCard>
          </div>

          {/* Paystack Merchant Escrow & Controlled Transfer Governance */}
          <GlassCard variant="3d" className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-glow">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#111318] flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#9A6B32]" />
                Paystack Merchant Escrow, Daily Reconciliation &amp; Controlled Transfer Payouts
              </p>
              <p className="text-xs text-stone-600">
                100% of guest checkout settles into the central Paystack merchant balance (no automatic Subaccounts/Splits). Partner rental principal stays Pending until 2:00 PM WAT check-in and 6 dispute-free hours, then releases via Super Admin Paystack Transfers API.
              </p>
              {reconciliationResult && (
                <p className="text-xs font-mono text-emerald-800 pt-1">{reconciliationResult}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleRunReconciliation()}
              disabled={reconciling}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#111318] text-white shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? "animate-spin" : ""}`} />
              Run Daily Reconciliation
            </button>
          </GlassCard>

          {/* Partner Escrow & Controlled Payout Release Queue */}
          <GlassCard variant="widget" className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#9A6B32]" />
                Partner Escrow Holdings &amp; Controlled Payout Queue
              </h4>
              <button
                type="button"
                onClick={() => {
                  const res = runAutoCheckInCycle();
                  if (res.autoCheckedInRefs.length === 0) {
                    notify("No bookings awaiting 2:00 PM WAT auto check-in right now.");
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-stone-300 text-[#111318]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Run 2:00 PM Check-In Sync
              </button>
            </div>

            <div className="space-y-3">
              {bookings
                .filter((b) => b.paymentVerified && b.status !== "cancelled")
                .map((b) => {
                  const partner = b.partnerUid
                    ? partnerProfiles.find((p) => p.ownerUid === b.partnerUid) ?? null
                    : null;
                  const bIssues = supportIssues.filter((i) => i.bookingRef === b.bookingRef);
                  const eligibility = canReleasePartnerPayout({
                    booking: b,
                    partnerProfile: partner,
                    supportIssues: bIssues,
                  });
                  const scheduledCheckIn = computeScheduledCheckInIso(b.startIso, b.category);

                  return (
                    <div
                      key={b.bookingRef}
                      className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-mono font-semibold text-[#111318]">
                          {b.bookingRef} · {b.listingTitle} · Principal:{" "}
                          {formatNairaFromKobo(b.rentalPrincipalKobo)}
                        </p>
                        <p className="text-stone-600">
                          Partner: {partner?.displayAttribution ?? b.partnerUid ?? "Unassigned"} ·{" "}
                          {partner?.bankDetails
                            ? `${partner.bankDetails.bankName} (${partner.bankDetails.accountNumber})`
                            : "Missing Bank Details"}{" "}
                          · 2 PM Check-In: {formatAfricaLagos(b.checkedInAtIso ?? scheduledCheckIn)} WAT
                        </p>
                        <p
                          className={`font-medium ${
                            eligibility.payoutStatus === "released"
                              ? "text-emerald-700"
                              : eligibility.payoutStatus === "held_dispute"
                              ? "text-rose-700"
                              : eligibility.eligible
                              ? "text-emerald-800"
                              : "text-amber-800"
                          }`}
                        >
                          {eligibility.reason}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {eligibility.payoutStatus === "released" ? (
                          <span className="font-mono font-semibold text-emerald-700">
                            Released ({b.payoutTransferRef ?? "Paid"})
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!eligibility.eligible}
                            onClick={() =>
                              releasePartnerPayout(
                                b.bookingRef,
                                "2:00 PM WAT check-in and 6-hour dispute-free window verified; controlled Paystack Transfer approved."
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#111318] text-white disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Release via Paystack Transfer
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </GlassCard>

          {/* Caution Deposit Refund Approvals (FIN-03) */}
          <GlassCard variant="widget" className="p-5 space-y-3">
            <h4 className="font-display text-base font-bold text-[#111318]">
              Caution Deposit Refund Approvals
            </h4>
            {bookings.filter((b) => b.cautionFeeKobo > 0).map((b) => (
              <div
                key={b.bookingRef}
                className="p-3.5 rounded-lg bg-[#F8F7F4] border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-mono font-semibold text-[#111318]">
                    {b.bookingRef} · {b.customerName} · Caution: {formatNairaFromKobo(b.cautionFeeKobo)}
                    {b.cautionDeductionKobo ? ` (Deduction: ${formatNairaFromKobo(b.cautionDeductionKobo)})` : ""}
                  </p>
                  <p className="text-stone-600 mt-0.5 capitalize">
                    Status: {b.cautionDepositStatus.replace(/_/g, " ")}
                    {b.cautionRefundRef ? ` · Ref: ${b.cautionRefundRef}` : ""}
                  </p>
                </div>
                {b.cautionDepositStatus !== "refunded" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <GlassInput
                      type="text"
                      placeholder="Bank/Paystack Refund Ref"
                      value={refundRefs[b.bookingRef] ?? `RFD-${b.bookingRef}`}
                      onChange={(e) =>
                        setRefundRefs((prev) => ({ ...prev, [b.bookingRef]: e.target.value }))
                      }
                      className="font-mono"
                    />
                    <GlassButton
                      type="button"
                      variant="primary"
                      onClick={() =>
                        approveCautionRefund(
                          b.bookingRef,
                          refundRefs[b.bookingRef] || `RFD-${b.bookingRef}`,
                          "Super Admin approved caution deposit refund release."
                        )
                      }
                      className="inline-flex items-center gap-1 bg-[#9A6B32]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve Refund
                    </GlassButton>
                  </div>
                ) : (
                  <span className="font-semibold text-emerald-700">Refunded & Audited</span>
                )}
              </div>
            ))}
          </GlassCard>

          {/* Full Separated Ledger — Mobile Cards & Desktop Table */}
          <div className="md:hidden space-y-3">
            {ledgerEntries.map((entry) => (
              <GlassCard
                key={entry.entryId}
                variant="widget"
                className="p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#111318]">
                    {entry.bookingRef}
                  </span>
                  <span className="capitalize font-semibold text-[#9A6B32]">
                    {entry.settlementStatus}
                  </span>
                </div>
                <p className="capitalize text-stone-700 font-medium">
                  {entry.category.replace(/_/g, " ")}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <span className="font-mono font-bold text-sm text-[#111318] tabular-nums">
                    {formatNairaFromKobo(entry.amountKobo)}
                  </span>
                  {entry.settlementStatus !== "paid" ? (
                    <button
                      type="button"
                      onClick={() =>
                        markLedgerSettled(
                          entry.entryId,
                          "paid" as LedgerEntry["settlementStatus"],
                          "Manual bank settlement verified by Super Admin."
                        )
                      }
                      className="px-3 min-h-[38px] text-xs font-semibold rounded-lg border border-stone-300 text-[#111318]"
                    >
                      Mark Paid
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-stone-500">{entry.entryId}</span>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>

          <GlassCard variant="widget" className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Entry ID</th>
                  <th className="py-3 px-4 font-semibold">Booking</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Amount (NGN)</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {ledgerEntries.map((entry) => (
                  <tr key={entry.entryId}>
                    <td className="py-3 px-4 font-mono text-stone-600">{entry.entryId}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#111318]">
                      {entry.bookingRef}
                    </td>
                    <td className="py-3 px-4 capitalize text-stone-700">
                      {entry.category.replace(/_/g, " ")}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#111318] tabular-nums">
                      {formatNairaFromKobo(entry.amountKobo)}
                    </td>
                    <td className="py-3 px-4 capitalize font-semibold text-[#9A6B32]">
                      {entry.settlementStatus}
                    </td>
                    <td className="py-3 px-4">
                      {entry.settlementStatus !== "paid" && (
                        <button
                          type="button"
                          onClick={() =>
                            markLedgerSettled(
                              entry.entryId,
                              "paid" as LedgerEntry["settlementStatus"],
                              "Manual bank settlement verified by Super Admin."
                            )
                          }
                          className="text-xs font-semibold text-[#111318] underline hover:text-[#9A6B32]"
                        >
                          Mark Paid
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </div>
      )}

      {/* TAB 4: Apartment Feature Catalogue & Global System Config (WEB-04) */}
      {tab === "catalogue" && (
        <div className="space-y-8">
          {/* System Config Editor */}
          <GlassCard variant="3d" className="p-5 space-y-4 glass-shimmer">
            <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#9A6B32]" />
              Global Platform Configuration (Super Admin Only)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#111318] mb-1">
                  Operational Admin Cap
                </label>
                <GlassInput
                  type="number"
                  min={1}
                  max={50}
                  value={adminCapInput}
                  onChange={(e) => setAdminCapInput(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111318] mb-1">
                  Car Partial-Day Cutoff (Hours)
                </label>
                <GlassInput
                  type="number"
                  min={1}
                  max={23}
                  value={carCutoffInput}
                  onChange={(e) => setCarCutoffInput(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111318] mb-1">
                  ID Doc Retention (Days)
                </label>
                <GlassInput
                  type="number"
                  min={30}
                  value={retentionInput}
                  onChange={(e) => setRetentionInput(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#111318] mb-1">
                  Official WhatsApp Number
                </label>
                <GlassInput
                  type="text"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#111318] cursor-pointer">
                <input
                  type="checkbox"
                  checked={systemConfig.videoWatermarkEnabled}
                  onChange={(e) =>
                    updateSystemConfig(
                      { videoWatermarkEnabled: e.target.checked },
                      `Toggled VIDEO_WATERMARK_ENABLED to ${e.target.checked}`
                    )
                  }
                  className="accent-[#111318]"
                />
                Enable Async Video Watermarking (VIDEO_WATERMARK_ENABLED)
              </label>

              <GlassButton
                type="button"
                variant="primary"
                onClick={() =>
                  updateSystemConfig(
                    {
                      operationalAdminCap: Math.max(1, Number(adminCapInput) || 10),
                      carPartialDayCutoffHours: Math.max(1, Number(carCutoffInput) || 12),
                      identityDocRetentionDays: Math.max(30, Number(retentionInput) || 365),
                      officialWhatsAppNumber: whatsappInput.trim() || systemConfig.officialWhatsAppNumber,
                    },
                    "Super Admin updated global platform parameters."
                  )
                }
              >
                Save Global Configuration
              </GlassButton>
            </div>
          </GlassCard>

          {/* Configurable Apartment Feature & Synonym Catalogue (WEB-04) */}
          <GlassCard variant="widget" className="p-5 space-y-4">
            <h4 className="font-display text-base font-bold text-[#111318]">
              Apartment Feature & Synonym Catalogue ({featureCatalogue.length})
            </h4>
            <p className="text-xs text-stone-600">
              Add, rename, or deactivate searchable apartment filters and keyword synonyms without code changes.
            </p>

            <form onSubmit={handleAddFeature} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <GlassInput
                type="text"
                value={featId}
                onChange={(e) => setFeatId(e.target.value)}
                placeholder="Feature ID (e.g. rooftop_lounge)"
                required
                className="font-mono"
              />
              <GlassInput
                type="text"
                value={featLabel}
                onChange={(e) => setFeatLabel(e.target.value)}
                placeholder="Display Label (e.g. Rooftop Lounge)"
                required
              />
              <select
                value={featGroup}
                onChange={(e) => setFeatGroup(e.target.value as FeatureGroup)}
                className="px-3 py-2 text-xs bg-white border-2 border-stone-300 rounded-lg text-[#111318] focus:ring-2 focus:ring-[#9A6B32] focus:border-[#9A6B32]"
              >
                <option value="entertainment">Entertainment</option>
                <option value="views">Views & Outdoors</option>
                <option value="arrangement">Arrangement</option>
                <option value="service">Service & Power</option>
                <option value="booking_payment">Booking & Payment</option>
                <option value="house_rules">House Rules</option>
              </select>
              <GlassButton
                type="submit"
                variant="primary"
              >
                Add / Update Feature
              </GlassButton>
              <GlassInput
                type="text"
                value={featSynonyms}
                onChange={(e) => setFeatSynonyms(e.target.value)}
                placeholder="Comma-separated synonyms (e.g. roof terrace, sky lounge, penthouse view)"
                className="sm:col-span-4"
              />
            </form>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg max-h-80 overflow-y-auto">
              {featureCatalogue.map((f) => (
                <div
                  key={f.featureId}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#111318]">{f.label}</span>{" "}
                    <span className="font-mono text-stone-500">({f.featureId})</span>
                    <span className="text-stone-400 mx-1.5">·</span>
                    <span className="text-stone-600">{f.synonyms.join(", ")}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFeatureActive(f.featureId)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border ${
                      f.active
                        ? "border-emerald-300 text-emerald-800"
                        : "border-stone-300 text-stone-500"
                    }`}
                  >
                    {f.active ? "Active" : "Inactive"}
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 5: Immutable Append-Only Audit Log (Invariant 5) */}
      {tab === "audit" && (
        <GlassCard variant="widget" className="overflow-hidden">
          <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[#111318] flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#9A6B32]" />
              Immutable Governance Audit Trail (Read-Only)
            </h4>
            <span className="text-xs font-mono text-stone-500">Timezone: Africa/Lagos (WAT)</span>
          </div>

          {/* Mobile Stacked Audit Cards */}
          <div className="md:hidden divide-y divide-stone-100">
            {auditLogs.map((log) => (
              <div key={log.logId} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#111318]">{log.action}</span>
                  <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                    {formatAfricaLagos(log.createdAt)}
                  </span>
                </div>
                <p className="text-stone-600 font-mono text-[11px]">
                  {log.actorUid} ({log.actorRole}) · {log.targetType}: {log.targetId}
                </p>
                <p className="text-stone-700">{log.reason}</p>
                {(log.beforeSummary || log.afterSummary) && (
                  <p className="text-[11px] font-mono text-stone-500 break-all">
                    {log.beforeSummary ? `${log.beforeSummary} → ` : ""}
                    {log.afterSummary}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Audit Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Timestamp (WAT)</th>
                  <th className="py-3 px-4 font-semibold">Actor</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Target</th>
                  <th className="py-3 px-4 font-semibold">Reason & Change Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {auditLogs.map((log) => (
                  <tr key={log.logId}>
                    <td className="py-3 px-4 font-mono text-stone-600 whitespace-nowrap tabular-nums">
                      {formatAfricaLagos(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-stone-700">
                      <span className="font-mono">{log.actorUid}</span>{" "}
                      <span className="text-stone-500">({log.actorRole})</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#111318]">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-stone-600">
                      {log.targetType}: {log.targetId}
                    </td>
                    <td className="py-3 px-4 text-stone-700">
                      <p>{log.reason}</p>
                      {(log.beforeSummary || log.afterSummary) && (
                        <p className="text-[11px] font-mono text-stone-500 mt-0.5">
                          {log.beforeSummary ? `${log.beforeSummary} → ` : ""}
                          {log.afterSummary}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB 6: Violations & Suspensions */}
      {tab === "violations" && (
        <div>
          <ViolationsPanel sessionToken={sessionToken} />
        </div>
      )}

      {/* TAB 7: Compensation */}
      {tab === "compensation" && (
        <div>
          <CompensationPanel sessionToken={sessionToken} />
        </div>
      )}

      {/* TAB 8: Disputes */}
      {tab === "disputes" && (
        <div>
          <DisputesPanel sessionToken={sessionToken} />
        </div>
      )}

      {tab === "faqs" && (
        <div>
          <FAQManagement />
        </div>
      )}

      {tab === "reviews" && (
        <div>
          <ReviewModeration />
        </div>
      )}
    </div>
  );
}
