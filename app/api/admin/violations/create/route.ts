import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import { getRecommendedConsequence, computeSuspensionEndDate } from "@/lib/domain/partner-violations";
import type { ViolationType, ViolationSeverity, PartnerViolation } from "@/lib/types";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateViolationRequest {
  partnerUid: string;
  violationType: ViolationType;
  severity: ViolationSeverity;
  bookingRef?: string;
  listingId?: string;
  description: string;
  evidence: string[];
}

/**
 * POST /api/admin/violations/create
 * Creates a new violation record for a partner.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as CreateViolationRequest;
    const { partnerUid, violationType, severity, bookingRef, listingId, description, evidence } = body;

    if (!partnerUid || !violationType || !severity || !description) {
      return NextResponse.json(
        { error: "Missing required fields: partnerUid, violationType, severity, description" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const partner = await repos.partners.getPartner(partnerUid);
    if (!partner) {
      return NextResponse.json({ error: "Partner not found" }, { status: 404 });
    }

    // Get prior violations for this partner
    const allViolations = await repos.violations.listByPartner(partnerUid);
    const confirmedViolations = allViolations.filter((v) => v.status === "confirmed");

    // Get recommended consequence
    const recommendedConsequence = getRecommendedConsequence({
      violationType,
      severity,
      priorConfirmedViolations: confirmedViolations,
    });

    const nowIso = new Date().toISOString();
    const violationId = `VIO-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    const violation: PartnerViolation = {
      violationId,
      partnerUid,
      partnerDisplayName: partner.displayAttribution,
      violationType,
      severity,
      bookingRef,
      listingId,
      description,
      evidence: evidence || [],
      reportedBy: authResult.session.uid,
      reportedByRole: authResult.session.role,
      status: "pending",
      consequenceApplied: recommendedConsequence,
      createdAt: nowIso,
    };

    await repos.violations.saveViolation(violation);

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "violation_created",
      targetType: "violation",
      targetId: violationId,
      reason: `Created ${severity} ${violationType} violation for partner ${partnerUid}`,
      afterSummary: JSON.stringify({ violationId, recommendedConsequence }),
    });

    return NextResponse.json({
      success: true,
      violation,
      recommendedConsequence,
    });
  } catch (error) {
    console.error("Error creating violation:", error);
    return NextResponse.json(
      { error: "Internal server error while creating violation" },
      { status: 500 }
    );
  }
}
