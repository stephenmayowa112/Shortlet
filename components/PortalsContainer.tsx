"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Building2, Shield, UserCog } from "lucide-react";
import { useMarketplace } from "@/components/MarketplaceProvider";
import type { UserRole } from "@/lib/types";

const PartnerPortal = dynamic(
  () => import("@/components/PartnerPortal").then((mod) => mod.PartnerPortal),
  {
    ssr: false,
    loading: () => <div className="py-10 text-sm text-stone-500">Loading Partner Dashboard...</div>,
  }
);

const AdminPortal = dynamic(
  () => import("@/components/AdminPortal").then((mod) => mod.AdminPortal),
  {
    ssr: false,
    loading: () => <div className="py-10 text-sm text-stone-500">Loading Operational Admin...</div>,
  }
);

const SuperAdminPortal = dynamic(
  () => import("@/components/SuperAdminPortal").then((mod) => mod.SuperAdminPortal),
  {
    ssr: false,
    loading: () => <div className="py-10 text-sm text-stone-500">Loading Super Admin Console...</div>,
  }
);

type WorkspaceTab = "partner" | "operational_admin" | "super_admin";

function canAccessWorkspace(role: UserRole, workspace: WorkspaceTab): boolean {
  return (
    role === "super_admin" ||
    (workspace === "partner" && role === "partner") ||
    (workspace === "operational_admin" && role === "operational_admin")
  );
}

export function PortalsContainer() {
  const { activeRole, authenticatedUser, verifyAdminMfa } = useMarketplace();
  const [workspace, setWorkspace] = useState<WorkspaceTab>(
    activeRole === "super_admin"
      ? "super_admin"
      : activeRole === "operational_admin"
      ? "operational_admin"
      : "partner"
  );
  const [totpCode, setTotpCode] = useState("");
  const [mfaPending, setMfaPending] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);

  const allWorkspaceChoices: WorkspaceTab[] = [
    "partner",
    "operational_admin",
    "super_admin",
  ];
  const workspaceChoices = allWorkspaceChoices.filter((choice) =>
    canAccessWorkspace(activeRole, choice)
  );

  const defaultWorkspace: WorkspaceTab | null =
    activeRole === "super_admin"
      ? "super_admin"
      : activeRole === "operational_admin"
      ? "operational_admin"
      : activeRole === "partner"
      ? "partner"
      : null;
  const currentWorkspace = workspaceChoices.includes(workspace)
    ? workspace
    : defaultWorkspace ?? "partner";

  const handleSelectWorkspace = (next: WorkspaceTab) => {
    if (!canAccessWorkspace(activeRole, next)) return;
    setWorkspace(next);
  };

  const handleVerifyMfa = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMfaPending(true);
    setMfaError(null);
    try {
      await verifyAdminMfa(totpCode);
      setTotpCode("");
    } catch (error) {
      setMfaError(
        error instanceof Error ? error.message : "Unable to verify your authenticator code."
      );
    } finally {
      setMfaPending(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A6B32]">
            Role-Scoped Operations
          </p>
          <h1 className="font-display text-3xl font-bold text-[#111318] tracking-tight mt-1">
            Partner &amp; Admin Portals
          </h1>
          <p className="text-sm text-stone-600 mt-1 max-w-2xl">
            Every workspace enforces strict server-aligned RBAC/RLS role boundaries and database-level slot locks: partners see only their own listings, operational admins coordinate enquiries and bookings without owner private numbers, and the Super Admin governs approvals, finance, and audit logs.
          </p>
        </div>

        {authenticatedUser && (
          <p className="text-xs font-mono text-stone-500">
            Signed in: {authenticatedUser.email}
          </p>
        )}
      </div>

      {authenticatedUser?.role === "super_admin" && !authenticatedUser.mfaVerified ? (
        <form
          onSubmit={handleVerifyMfa}
          className="max-w-md rounded-xl border border-stone-200 bg-white/80 p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-[#111318]">
              Verify your authenticator
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Enter the six-digit code to continue to the Super Admin portal.
            </p>
          </div>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={totpCode}
            onChange={(event) => setTotpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            aria-label="Six-digit authenticator code"
            className="w-full rounded-lg border border-stone-300 px-4 py-3 font-mono tracking-[0.3em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B32]"
          />
          {mfaError && (
            <p role="alert" className="text-sm text-red-700">
              {mfaError}
            </p>
          )}
          <button
            type="submit"
            disabled={mfaPending || totpCode.length !== 6}
            className="clay-control min-h-[44px] rounded-lg bg-[#111318] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mfaPending ? "Verifying..." : "Verify code"}
          </button>
        </form>
      ) : !authenticatedUser || workspaceChoices.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white/80 p-6 text-sm text-stone-600">
          {authenticatedUser
            ? "This Google account does not have a partner or staff portal role assigned."
            : "Sign in with an authorized Google account to access a partner or staff portal."}
        </div>
      ) : (
        <>
          {/* Role Workspace Switcher */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {workspaceChoices.includes("partner") && (
              <button
                type="button"
                onClick={() => handleSelectWorkspace("partner")}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  currentWorkspace === "partner"
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-white text-[#111318] border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-sm">
                  <Building2 className="w-4 h-4 text-[#9A6B32]" />
                  Partner Dashboard
                </div>
                <p
                  className={`text-xs mt-1 ${
                    currentWorkspace === "partner" ? "text-stone-300" : "text-stone-500"
                  }`}
                >
                  Agents, owners &amp; managers · KYC onboarding &amp; server-watermarked media uploads
                </p>
              </button>
            )}

            {workspaceChoices.includes("operational_admin") && (
              <button
                type="button"
                onClick={() => handleSelectWorkspace("operational_admin")}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  currentWorkspace === "operational_admin"
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-white text-[#111318] border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-sm">
                  <UserCog className="w-4 h-4 text-[#9A6B32]" />
                  Operational Admin
                </div>
                <p
                  className={`text-xs mt-1 ${
                    currentWorkspace === "operational_admin" ? "text-stone-300" : "text-stone-500"
                  }`}
                >
                  Official WhatsApp inbox, bookings, live video inspections, review moderation &amp; support
                </p>
              </button>
            )}

            {workspaceChoices.includes("super_admin") && (
              <button
                type="button"
                onClick={() => handleSelectWorkspace("super_admin")}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  currentWorkspace === "super_admin"
                    ? "bg-[#111318] text-white border-[#111318]"
                    : "bg-white text-[#111318] border-stone-200 hover:border-stone-300"
                }`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-sm">
                  <Shield className="w-4 h-4 text-[#9A6B32]" />
                  Super Admin Console
                </div>
                <p
                  className={`text-xs mt-1 ${
                    currentWorkspace === "super_admin" ? "text-stone-300" : "text-stone-500"
                  }`}
                >
                  KYC &amp; listing approvals, separated financial ledger, caution refunds, config &amp; audit trail
                </p>
              </button>
            )}
          </div>

          {/* Active Workspace */}
          <div>
            {currentWorkspace === "partner" && <PartnerPortal />}
            {currentWorkspace === "operational_admin" && <AdminPortal />}
            {currentWorkspace === "super_admin" && <SuperAdminPortal />}
          </div>
        </>
      )}
    </section>
  );
}
