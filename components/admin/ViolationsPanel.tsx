"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AlertTriangle, Shield, Clock, Ban, CheckCircle, XCircle } from "lucide-react";
import type {
  PartnerViolation,
  ViolationType,
  ViolationSeverity,
  ConsequenceType,
  ViolationStatus,
} from "@/lib/types";

interface ViolationsPanelProps {
  sessionToken?: string;
}

export default function ViolationsPanel({ sessionToken = "" }: ViolationsPanelProps) {
  const [violations, setViolations] = useState<PartnerViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedViolation, setSelectedViolation] = useState<PartnerViolation | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const loadViolations = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/violations/list", {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setViolations(data.violations || []);
      }
    } catch (error) {
      console.error("Error loading violations:", error);
    } finally {
      setLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/admin/violations/list", {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (!cancelled && response.ok) {
          const data = await response.json();
          setViolations(data.violations || []);
        }
      } catch (error) {
        console.error("Error loading violations:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

  const getSeverityColor = (severity: ViolationSeverity) => {
    switch (severity) {
      case "critical": return "text-red-700 bg-red-50 border-red-200";
      case "major": return "text-orange-700 bg-orange-50 border-orange-200";
      case "minor": return "text-yellow-700 bg-yellow-50 border-yellow-200";
      default: return "text-gray-700 bg-gray-50 border-gray-200";
    }
  };

  const getStatusColor = (status: ViolationStatus) => {
    switch (status) {
      case "confirmed": return "text-red-700 bg-red-50";
      case "dismissed": return "text-green-700 bg-green-50";
      case "under_investigation": return "text-blue-700 bg-blue-50";
      case "appealed": return "text-purple-700 bg-purple-50";
      default: return "text-gray-700 bg-gray-50";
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
            <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#111318]">
                Partner Violations
              </h1>
              <p className="text-sm text-stone-600">
                {violations.length} total violations
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="h-10 px-4 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800"
          >
            Report Violation
          </button>
        </div>

        {/* Violations List */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Partner
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Consequence
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {violations.map((violation) => (
                  <tr key={violation.violationId} className="hover:bg-stone-50">
                    <td className="px-4 py-3 text-sm text-[#111318]">
                      {violation.partnerDisplayName}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {violation.violationType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium border ${getSeverityColor(violation.severity)}`}>
                        {violation.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(violation.status)}`}>
                        {violation.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {violation.consequenceApplied.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-sm text-stone-600">
                      {new Date(violation.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedViolation(violation)}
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
        {selectedViolation && (
          <ViolationDetailModal
            violation={selectedViolation}
            sessionToken={sessionToken}
            onClose={() => setSelectedViolation(null)}
            onUpdate={loadViolations}
          />
        )}

        {/* Create Form Modal */}
        {showCreateForm && (
          <CreateViolationModal
            sessionToken={sessionToken}
            onClose={() => setShowCreateForm(false)}
            onCreate={loadViolations}
          />
        )}
      </div>
    </div>
  );
}

function ViolationDetailModal({
  violation,
  sessionToken,
  onClose,
  onUpdate,
}: {
  violation: PartnerViolation;
  sessionToken: string;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [investigationNotes, setInvestigationNotes] = useState(violation.investigationNotes || "");
  const [status, setStatus] = useState<ViolationStatus>(violation.status);
  const [submitting, setSubmitting] = useState(false);

  const handleReview = async () => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/violations/review", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          violationId: violation.violationId,
          status,
          investigationNotes,
        }),
      });

      if (response.ok) {
        onUpdate();
        onClose();
      }
    } catch (error) {
      console.error("Error reviewing violation:", error);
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
              Violation Details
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
            <label className="text-xs font-semibold text-stone-700 uppercase">Partner</label>
            <p className="text-sm text-[#111318] mt-1">{violation.partnerDisplayName}</p>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Type</label>
            <p className="text-sm text-[#111318] mt-1">
              {violation.violationType.replace(/_/g, " ")}
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase">Description</label>
            <p className="text-sm text-stone-600 mt-1">{violation.description}</p>
          </div>

          {violation.bookingRef && (
            <div>
              <label className="text-xs font-semibold text-stone-700 uppercase">Booking Ref</label>
              <p className="text-sm text-[#111318] mt-1">{violation.bookingRef}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Investigation Notes
            </label>
            <textarea
              value={investigationNotes}
              onChange={(e) => setInvestigationNotes(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              rows={4}
              placeholder="Enter investigation findings..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ViolationStatus)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            >
              <option value="pending">Pending</option>
              <option value="under_investigation">Under Investigation</option>
              <option value="confirmed">Confirmed</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleReview}
              disabled={submitting}
              className="flex-1 h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Review"}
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

function CreateViolationModal({
  sessionToken,
  onClose,
  onCreate,
}: {
  sessionToken: string;
  onClose: () => void;
  onCreate: () => void;
}) {
  const [formData, setFormData] = useState({
    partnerUid: "",
    violationType: "policy_violation" as ViolationType,
    severity: "minor" as ViolationSeverity,
    description: "",
    bookingRef: "",
    listingId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/violations/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          ...formData,
          evidence: [],
        }),
      });

      if (response.ok) {
        onCreate();
        onClose();
      }
    } catch (error) {
      console.error("Error creating violation:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-stone-200">
          <h2 className="font-display text-xl font-semibold text-[#111318]">
            Report New Violation
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Partner UID *
            </label>
            <input
              type="text"
              required
              value={formData.partnerUid}
              onChange={(e) => setFormData({ ...formData, partnerUid: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              placeholder="partner_xxx"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Violation Type *
            </label>
            <select
              required
              value={formData.violationType}
              onChange={(e) => setFormData({ ...formData, violationType: e.target.value as ViolationType })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            >
              <option value="policy_violation">Policy Violation</option>
              <option value="double_booking_breach">Double Booking Breach</option>
              <option value="fake_listing">Fake Listing</option>
              <option value="misrepresentation">Misrepresentation</option>
              <option value="no_show">No Show</option>
              <option value="property_damage_dispute">Property Damage Dispute</option>
              <option value="harassment">Harassment</option>
              <option value="payment_fraud">Payment Fraud</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Severity *
            </label>
            <select
              required
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value as ViolationSeverity })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            >
              <option value="minor">Minor</option>
              <option value="major">Major</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Description *
            </label>
            <textarea
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              rows={4}
              placeholder="Describe the violation..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Booking Reference (Optional)
            </label>
            <input
              type="text"
              value={formData.bookingRef}
              onChange={(e) => setFormData({ ...formData, bookingRef: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              placeholder="BK-xxx"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 h-10 rounded-lg bg-[#111318] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Violation"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-10 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-[#111318] hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
