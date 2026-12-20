import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import { computePartnerStatus } from "@/lib/domain/partner-violations";
import { revokeAllUserSessions } from "@/lib/security/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AppealDecisionRequest {
  violationId: string;
  decision: "upheld" | "overturned" | "reduced";
  reason: string;
  reducedConsequence?: string;
}

/**
 * POST /api/admin/violations/appeal
 * Processes an appeal decision for a confirmed violation.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as AppealDecisionRequest;
    const { violationId, decision, reason, reducedConsequence } = body;

    if (!violationId || !decision || !reason) {
      return NextResponse.json(
        { error: "Missing required fields: violationId, decision, reason" },
        { status: 400 }
      );
    }

    if (!["upheld", "overturned", "reduced"].includes(decision)) {
      return NextResponse.json(
        { error: "Decision must be 'upheld', 'overturned', or 'reduced'" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const violation = await repos.violations.getViolation(violationId);
    if (!violation) {
      return NextResponse.json({ error: "Violation not found" }, { status: 404 });
    }

    if (violation.status !== "appealed" && violation.status !== "confirmed") {
      return NextResponse.json(
        { error: "Only appealed or confirmed violations can be reviewed for appeal" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const updates: Partial<typeof violation> = {
      appealDecision: decision,
      appealResolvedAt: nowIso,
      appealResolvedBy: authResult.session.uid,
      status: decision === "overturned" ? "dismissed" : "confirmed",
    };

    if (decision === "overturned") {
      updates.consequenceApplied = "none";
      updates.consequenceReason = `Appeal overturned: ${reason}`;
    } else if (decision === "reduced" && reducedConsequence) {
      updates.consequenceApplied = reducedConsequence as typeof violation.consequenceApplied;
      updates.consequenceReason = `Appeal reduced consequence: ${reason}`;
    }

    const updatedViolation = { ...violation, ...updates };
    await repos.violations.saveViolation(updatedViolation);

    // Recalculate partner status based on new violation state
    const partner = await repos.partners.getPartner(violation.partnerUid);
    if (partner) {
      const allViolations = await repos.violations.listByPartner(violation.partnerUid);
      const newStatus = computePartnerStatus({
        currentStatus: partner.verificationStatus,
        activeViolations: allViolations,
        nowIso,
      });

      if (newStatus !== partner.verificationStatus) {
        await repos.partners.savePartner({
          ...partner,
          verificationStatus: newStatus,
          updatedAt: nowIso,
        });

        // Revoke sessions if still suspended/banned
        if (["temporarily_suspended", "permanently_banned", "suspended"].includes(newStatus)) {
          revokeAllUserSessions(violation.partnerUid);
        }
      }
    }

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "violation_appeal_decided",
      targetType: "violation",
      targetId: violationId,
      reason: `Appeal decision: ${decision} - ${reason}`,
      beforeSummary: JSON.stringify({ appealDecision: null }),
      afterSummary: JSON.stringify({ decision, reducedConsequence }),
    });

    return NextResponse.json({
      success: true,
      violation: updatedViolation,
    });
  } catch (error) {
    console.error("Error processing appeal:", error);
    return NextResponse.json(
      { error: "Internal server error while processing appeal" },
      { status: 500 }
    );
  }
}
