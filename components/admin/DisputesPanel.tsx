"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Scale, AlertCircle, CheckCircle, Clock, FileText, Image as ImageIcon } from "lucide-react";
import type { DisputeRecord, DisputeEvidence, DisputeResolution } from "@/lib/types";

interface DisputesPanelProps {
  sessionToken?: string;
}

export default function DisputesPanel({ sessionToken = "" }: DisputesPanelProps) {
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null);

  const loadDisputes = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/disputes/list", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setDisputes(data.disputes || []);
      }
    } catch (error) {
      console.error("Error loading disputes:", error);
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/admin/disputes/list", {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (!cancelled && response.ok) {
          const data = await response.json();
          setDisputes(data.disputes || []);
        }
      } catch (error) {
        console.error("Error loading disputes:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

  const getStatusColor = (status: DisputeRecord["status"]) => {
    switch (status) {
      case "resolved": return "text-green-700 bg-green-50";
      case "escalated": return "text-red-700 bg-red-50";
      case "under_investigation": return "text-blue-700 bg-blue-50";
      case "awaiting_decision": return "text-purple-700 bg-purple-50";
      default: return "text-yellow-700 bg-yellow-50";
    }
  };

  const getPriorityColor = (priority: DisputeRecord["priority"]) => {
    switch (priority) {
      case "urgent": return "text-red-700 bg-red-50 border-red-200";
      case "high": return "text-orange-700 bg-orange-50 border-orange-200";
      case "medium": return "text-yellow-700 bg-yellow-50 border-yellow-200";
      default: return "text-gray-700 bg-gray-50 border-gray-200";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-stone-200 rounded w-1/4"></div>
            <div className="h-64 bg-stone-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#111318]">
                Dispute Resolution
              </h1>
              <p className="text-sm text-stone-600">
                {disputes.length} total disputes
              </p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {["submitted", "evidence_collection", "under_investigation", "awaiting_decision", "resolved"].map((status) => {
            const count = disputes.filter((d) => d.status === status).length;
            return (
              <div key={status} className="bg-white border border-stone-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-stone-700 uppercase mb-1">
                  {status.replace(/_/g, " ")}
                </div>
                <div className="text-2xl font-bold text-[#111318]">{count}</div>
              </div>
            );
          })}
        </div>

        {/* Disputes List */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Dispute ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Evidence
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Initiated
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {disputes.map((dispute) => (
                  <tr key={dispute.disputeId} className="hover:bg-stone-50">
                    <td className="px-4 py-3 text-sm font-mono text-[#111318]">
                      {dispute.disputeId}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {dispute.disputeType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium border ${getPriorityColor(dispute.priority)}`}>
                        {dispute.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(dispute.status)}`}>
                        {dispute.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {dispute.evidence.length} items
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {new Date(dispute.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedDispute(dispute)}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Modal */}
        {selectedDispute && (
          <DisputeDetailModal
            dispute={selectedDispute}
            sessionToken={sessionToken}
            onClose={() => setSelectedDispute(null)}
            onUpdate={loadDisputes}
          />
        )}
      </div>
    </div>
  );
}

function DisputeDetailModal({
  dispute,
  sessionToken,
  onClose,
  onUpdate,
}: {
  dispute: DisputeRecord;
  sessionToken: string;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"details" | "evidence" | "resolution">("details");
  const [investigationNotes, setInvestigationNotes] = useState(dispute.investigationNotes || "");
  const [finalResolution, setFinalResolution] = useState<DisputeResolution | "">(dispute.finalResolution || "");
  const [resolutionReason, setResolutionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAssign = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/disputes/assign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          disputeId: dispute.disputeId,
          investigatorUid: "admin_current", // In real app, select from list
        }),
      });

      if (response.ok) {
        onUpdate();
      }
    } catch (error) {
      console.error("Error assigning dispute:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInvestigate = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/disputes/investigate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          disputeId: dispute.disputeId,
          investigationNotes,
        }),
      });

      if (response.ok) {
        onUpdate();
      }
    } catch (error) {
      console.error("Error investigating dispute:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async () => {
    if (!finalResolution || !resolutionReason) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/disputes/resolve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          disputeId: dispute.disputeId,
          finalResolution,
          resolutionReason,
          createCompensation: true,
          compensationReason: "owner_double_booking", // Map based on resolution
        }),
      });

      if (response.ok) {
        onUpdate();
        onClose();
      }
    } catch (error) {
      console.error("Error resolving dispute:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const guestEvidenceCount = dispute.evidence.filter((e) => e.submittedByRole === "customer").length;
  const ownerEvidenceCount = dispute.evidence.filter((e) => e.submittedByRole === "partner").length;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full my-8">
        <div className="p-6 border-b border-stone-200">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#111318]">
              Dispute {dispute.disputeId}
            </h2>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-600"
            >
              ✕
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mt-4 border-b border-stone-200">
            {(["details", "evidence", "resolution"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? "border-[#111318] text-[#111318]"
                    : "border-transparent text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {activeTab === "details" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Booking Ref</label>
                  <p className="text-sm font-mono text-[#111318] mt-1">{dispute.bookingRef}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Dispute Type</label>
                  <p className="text-sm text-[#111318] mt-1">
                    {dispute.disputeType.replace(/_/g, " ")}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 uppercase">Summary</label>
                <p className="text-sm text-stone-600 mt-1">{dispute.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Initiated By</label>
                  <p className="text-sm text-[#111318] mt-1">{dispute.initiatedByRole}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Priority</label>
                  <p className="text-sm text-[#111318] mt-1">{dispute.priority}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Evidence Deadline</label>
                  <p className="text-sm text-stone-600 mt-1">
                    {dispute.evidenceDeadlineIso
                      ? new Date(dispute.evidenceDeadlineIso).toLocaleString()
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-700 uppercase">Resolution Deadline</label>
                  <p className="text-sm text-stone-600 mt-1">
                    {dispute.resolutionDeadlineIso
                      ? new Date(dispute.resolutionDeadlineIso).toLocaleString()
                      : "N/A"}
                  </p>
                </div>
              </div>

              {dispute.status === "submitted" && (
                <button
                  onClick={handleAssign}
                  disabled={submitting}
                  className="w-full h-10 mt-4 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
                >
                  {submitting ? "Assigning..." : "Assign to Me"}
                </button>
              )}
            </div>
          )}

          {activeTab === "evidence" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="text-xs font-semibold text-blue-700 uppercase mb-1">
                    Guest Evidence
                  </div>
                  <div className="text-2xl font-bold text-blue-900">{guestEvidenceCount}</div>
                </div>
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="text-xs font-semibold text-orange-700 uppercase mb-1">
                    Owner Evidence
                  </div>
                  <div className="text-2xl font-bold text-orange-900">{ownerEvidenceCount}</div>
                </div>
              </div>

              {dispute.evidence.length === 0 ? (
                <div className="text-center py-8 text-stone-500">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No evidence submitted yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dispute.evidence.map((evidence) => (
                    <div
                      key={evidence.evidenceId}
                      className="border border-stone-200 rounded-lg p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          evidence.submittedByRole === "customer"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-orange-50 text-orange-600"
                        }`}>
                          {evidence.evidenceType === "photo" ? (
                            <ImageIcon className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-semibold text-stone-700 uppercase">
                              {evidence.submittedByRole}
                            </span>
                            <span className="text-xs text-stone-500">
                              {new Date(evidence.submittedAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-stone-600">{evidence.description}</p>
                          {evidence.fileUrl && (
                            <a
                              href={evidence.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 hover:text-blue-700 mt-1 inline-block"
                            >
                              View file →
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {dispute.status === "under_investigation" && (
                <div className="mt-6 space-y-3">
                  <label className="block text-sm font-medium text-stone-700">
                    Investigation Notes
                  </label>
                  <textarea
                    value={investigationNotes}
                    onChange={(e) => setInvestigationNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                    rows={4}
                    placeholder="Document your investigation findings..."
                  />
                  <button
                    onClick={handleInvestigate}
                    disabled={submitting || !investigationNotes}
                    className="w-full h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
                  >
                    {submitting ? "Saving..." : "Complete Investigation"}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "resolution" && (
            <div className="space-y-4">
              {dispute.recommendedResolution && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-semibold text-blue-900">
                      Recommended Resolution
                    </span>
                  </div>
                  <p className="text-sm text-blue-800">
                    {dispute.recommendedResolution.replace(/_/g, " ")}
                  </p>
                </div>
              )}

              {dispute.status === "awaiting_decision" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">
                      Final Resolution *
                    </label>
                    <select
                      value={finalResolution}
                      onChange={(e) => setFinalResolution(e.target.value as DisputeResolution)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                    >
                      <option value="">Select resolution...</option>
                      <option value="guest_favor_full_refund">Guest Favor - Full Refund</option>
                      <option value="guest_favor_partial_refund">Guest Favor - Partial Refund</option>
                      <option value="owner_favor_no_refund">Owner Favor - No Refund</option>
                      <option value="owner_favor_damage_compensation">Owner Favor - Damage Compensation</option>
                      <option value="mutual_settlement">Mutual Settlement</option>
                      <option value="no_fault_found">No Fault Found</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-stone-700 mb-2">
                      Resolution Reason *
                    </label>
                    <textarea
                      value={resolutionReason}
                      onChange={(e) => setResolutionReason(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                      rows={4}
                      placeholder="Explain the reasoning behind this resolution..."
                    />
                  </div>

                  <button
                    onClick={handleResolve}
                    disabled={submitting || !finalResolution || !resolutionReason}
                    className="w-full h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
                  >
                    {submitting ? "Resolving..." : "Resolve Dispute"}
                  </button>
                </>
              )}

              {dispute.status === "resolved" && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-semibold text-green-900">
                      Dispute Resolved
                    </span>
                  </div>
                  <p className="text-sm text-green-800 mb-2">
                    <strong>Resolution:</strong> {dispute.finalResolution?.replace(/_/g, " ")}
                  </p>
                  <p className="text-sm text-green-800">
                    <strong>Reason:</strong> {dispute.resolutionReason}
                  </p>
                  {dispute.resolvedAt && (
                    <p className="text-xs text-green-700 mt-2">
                      Resolved on {new Date(dispute.resolvedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
