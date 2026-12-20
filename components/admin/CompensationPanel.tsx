"use client";

import React, { useState, useEffect, useCallback } from "react";
import { DollarSign, CheckCircle, XCircle, Clock, ArrowRight } from "lucide-react";
import type { CompensationRecord, CompensationReason } from "@/lib/types";

interface CompensationPanelProps {
  sessionToken?: string;
}

export default function CompensationPanel({ sessionToken = "" }: CompensationPanelProps) {
  const [compensations, setCompensations] = useState<CompensationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompensation, setSelectedCompensation] = useState<CompensationRecord | null>(null);
  const [showProposeForm, setShowProposeForm] = useState(false);

  const loadCompensations = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/compensation/list", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCompensations(data.compensations || []);
      }
    } catch (error) {
      console.error("Error loading compensations:", error);
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/admin/compensation/list", {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (!cancelled && response.ok) {
          const data = await response.json();
          setCompensations(data.compensations || []);
        }
      } catch (error) {
        console.error("Error loading compensations:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

  const getStatusColor = (status: CompensationRecord["status"]) => {
    switch (status) {
      case "executed": return "text-green-700 bg-green-50";
      case "approved": return "text-blue-700 bg-blue-50";
      case "rejected": return "text-red-700 bg-red-50";
      default: return "text-yellow-700 bg-yellow-50";
    }
  };

  const formatAmount = (kobo: number) => {
    return `₦${(kobo / 100).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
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
            <div className="w-10 h-10 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#111318]">
                Compensation Management
              </h1>
              <p className="text-sm text-stone-600">
                {compensations.length} total compensations
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowProposeForm(true)}
            className="h-10 px-4 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800"
          >
            Propose Compensation
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {["proposed", "approved", "executed", "rejected"].map((status) => {
            const count = compensations.filter((c) => c.status === status).length;
            const total = compensations
              .filter((c) => c.status === status)
              .reduce((sum, c) => sum + c.totalCompensationKobo, 0);
            return (
              <div key={status} className="bg-white border border-stone-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-stone-700 uppercase mb-1">
                  {status}
                </div>
                <div className="text-2xl font-bold text-[#111318]">{count}</div>
                <div className="text-xs text-stone-600 mt-1">
                  {formatAmount(total)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Compensations List */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Booking Ref
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Affected Party
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Total Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {compensations.map((compensation) => (
                  <tr key={compensation.compensationId} className="hover:bg-stone-50">
                    <td className="px-4 py-3 text-sm font-mono text-[#111318]">
                      {compensation.bookingRef}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {compensation.reason.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {compensation.affectedParty}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-[#111318]">
                      {formatAmount(compensation.totalCompensationKobo)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(compensation.status)}`}>
                        {compensation.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {new Date(compensation.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedCompensation(compensation)}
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
        {selectedCompensation && (
          <CompensationDetailModal
            compensation={selectedCompensation}
            sessionToken={sessionToken}
            onClose={() => setSelectedCompensation(null)}
            onUpdate={loadCompensations}
            formatAmount={formatAmount}
          />
        )}

        {/* Propose Form Modal */}
        {showProposeForm && (
          <ProposeCompensationModal
            sessionToken={sessionToken}
            onClose={() => setShowProposeForm(false)}
            onPropose={loadCompensations}
          />
        )}
      </div>
    </div>
  );
}

function CompensationDetailModal({
  compensation,
  sessionToken,
  onClose,
  onUpdate,
  formatAmount,
}: {
  compensation: CompensationRecord;
  sessionToken: string;
  onClose: () => void;
  onUpdate: () => void;
  formatAmount: (kobo: number) => string;
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleApprove = async (approve: boolean) => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/compensation/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          compensationId: compensation.compensationId,
          approve,
          rejectionReason: approve ? undefined : "Rejected by admin",
        }),
      });

      if (response.ok) {
        onUpdate();
        onClose();
      }
    } catch (error) {
      console.error("Error approving compensation:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecute = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/compensation/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          compensationId: compensation.compensationId,
          paystackTransferRef: `TRANS-${Date.now()}`,
        }),
      });

      if (response.ok) {
        onUpdate();
        onClose();
      }
    } catch (error) {
      console.error("Error executing compensation:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-stone-200">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#111318]">
              Compensation Details
            </h2>
            <button
              onClick={onClose}
              className="text-stone-400 hover:text-stone-600"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Booking Ref</label>
            <p className="text-sm font-mono text-[#111318] mt-1">{compensation.bookingRef}</p>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Reason</label>
            <p className="text-sm text-[#111318] mt-1">
              {compensation.reason.replace(/_/g, " ")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-stone-700 uppercase">Guest Refund</label>
              <p className="text-sm font-semibold text-[#111318] mt-1">
                {formatAmount(compensation.guestRefundKobo)}
              </p>
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-700 uppercase">Agent Compensation</label>
              <p className="text-sm font-semibold text-[#111318] mt-1">
                {formatAmount(compensation.agentCompensationKobo)}
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Total Amount</label>
            <p className="text-lg font-bold text-[#111318] mt-1">
              {formatAmount(compensation.totalCompensationKobo)}
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Status</label>
            <p className="text-sm text-[#111318] mt-1">{compensation.status}</p>
          </div>

          {compensation.status === "proposed" && (
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => handleApprove(true)}
                disabled={submitting}
                className="flex-1 h-10 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? "Processing..." : "Approve"}
              </button>
              <button
                onClick={() => handleApprove(false)}
                disabled={submitting}
                className="flex-1 h-10 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {submitting ? "Processing..." : "Reject"}
              </button>
            </div>
          )}

          {compensation.status === "approved" && (
            <div className="flex gap-3 pt-4">
              <button
                onClick={handleExecute}
                disabled={submitting}
                className="flex-1 h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
              >
                {submitting ? "Executing..." : "Execute Transfer"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProposeCompensationModal({
  sessionToken,
  onClose,
  onPropose,
}: {
  sessionToken: string;
  onClose: () => void;
  onPropose: () => void;
}) {
  const [bookingRef, setBookingRef] = useState("");
  const [reason, setReason] = useState<CompensationReason>("owner_double_booking");
  const [calculation, setCalculation] = useState<any>(null);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleCalculate = async () => {
    if (!bookingRef) return;

    setCalculating(true);
    try {
      const response = await fetch("/api/admin/compensation/calculate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ bookingRef, reason }),
      });

      if (response.ok) {
        const data = await response.json();
        setCalculation(data.calculation);
      }
    } catch (error) {
      console.error("Error calculating compensation:", error);
    } finally {
      setCalculating(false);
    }
  };

  const handlePropose = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/compensation/propose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ bookingRef, reason }),
      });

      if (response.ok) {
        onPropose();
        onClose();
      }
    } catch (error) {
      console.error("Error proposing compensation:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full">
        <div className="p-6 border-b border-stone-200">
          <h2 className="font-display text-xl font-semibold text-[#111318]">
            Propose Compensation
          </h2>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Booking Reference *
            </label>
            <input
              type="text"
              required
              value={bookingRef}
              onChange={(e) => setBookingRef(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              placeholder="BK-xxx"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Compensation Reason *
            </label>
            <select
              required
              value={reason}
              onChange={(e) => setReason(e.target.value as CompensationReason)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            >
              <option value="owner_double_booking">Owner Double Booking</option>
              <option value="fake_listing">Fake Listing</option>
              <option value="major_misrepresentation">Major Misrepresentation</option>
              <option value="no_show">No Show</option>
              <option value="platform_failure">Platform Failure</option>
              <option value="property_damage_refund">Property Damage Refund</option>
              <option value="service_failure">Service Failure</option>
            </select>
          </div>

          <button
            onClick={handleCalculate}
            disabled={calculating || !bookingRef}
            className="w-full h-10 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-[#111318] hover:bg-stone-50 disabled:opacity-50"
          >
            {calculating ? "Calculating..." : "Calculate Compensation"}
          </button>

          {calculation && (
            <div className="bg-stone-50 border border-stone-200 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Guest Refund:</span>
                <span className="font-semibold text-[#111318]">
                  ₦{(calculation.guestRefundKobo / 100).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Guest Inconvenience:</span>
                <span className="font-semibold text-[#111318]">
                  ₦{(calculation.guestInconvenienceKobo / 100).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-600">Agent Compensation:</span>
                <span className="font-semibold text-[#111318]">
                  ₦{(calculation.agentCompensationKobo / 100).toFixed(2)}
                </span>
              </div>
              <div className="border-t border-stone-300 pt-2 flex justify-between text-sm font-bold">
                <span className="text-[#111318]">Total:</span>
                <span className="text-[#111318]">
                  ₦{(calculation.totalCompensationKobo / 100).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              onClick={handlePropose}
              disabled={submitting || !calculation}
              className="flex-1 h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
            >
              {submitting ? "Proposing..." : "Propose Compensation"}
            </button>
            <button
              onClick={onClose}
              className="flex-1 h-10 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-[#111318] hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
