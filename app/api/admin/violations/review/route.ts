import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";
import { computePartnerStatus, computeSuspensionEndDate } from "@/lib/domain/partner-violations";
import { revokeAllUserSessions } from "@/lib/security/session";
import type { ViolationStatus, ConsequenceType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ReviewViolationRequest {
  violationId: string;
  status: ViolationStatus;
  investigationNotes?: string;
  consequenceApplied?: ConsequenceType;
  consequenceReason?: string;
}

/**
 * POST /api/admin/violations/review
 * Reviews and confirms/dismisses a violation, applying consequences.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as ReviewViolationRequest;
    const { violationId, status, investigationNotes, consequenceApplied, consequenceReason } = body;

    if (!violationId || !status) {
      return NextResponse.json(
        { error: "Missing required fields: violationId, status" },
        { status: 400 }
      );
    }

    if (!["confirmed", "dismissed", "under_investigation"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be 'confirmed', 'dismissed', or 'under_investigation'" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const violation = await repos.violations.getViolation(violationId);
    if (!violation) {
      return NextResponse.json({ error: "Violation not found" }, { status: 404 });
    }

    const nowIso = new Date().toISOString();
    const updates: Partial<typeof violation> = {
      status,
      investigationNotes: investigationNotes || violation.investigationNotes,
      investigatedBy: authResult.session.uid,
    };

    if (status === "confirmed") {
      updates.consequenceApplied = consequenceApplied || violation.consequenceApplied;
      updates.consequenceReason = consequenceReason;
      updates.resolvedAt = nowIso;
      updates.resolvedBy = authResult.session.uid;

      // Compute suspension dates if applicable
      if (
        ["14_day_suspension", "30_day_suspension", "90_day_suspension"].includes(
          updates.consequenceApplied || ""
        )
      ) {
        updates.suspensionStartIso = nowIso;
        updates.suspensionEndIso = computeSuspensionEndDate({
          consequenceType: updates.consequenceApplied!,
          startIso: nowIso,
        }) || undefined;
      }
    } else if (status === "dismissed") {
      updates.consequenceApplied = "none";
      updates.resolvedAt = nowIso;
      updates.resolvedBy = authResult.session.uid;
    }

    const updatedViolation = { ...violation, ...updates };
    await repos.violations.saveViolation(updatedViolation);

    // Update partner status if consequence was applied
    if (status === "confirmed") {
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

          // Revoke all sessions if partner is suspended or banned
          if (["temporarily_suspended", "permanently_banned", "suspended"].includes(newStatus)) {
            revokeAllUserSessions(violation.partnerUid);
          }
        }
      }
    }

    // Audit log
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "violation_reviewed",
      targetType: "violation",
      targetId: violationId,
      reason: `Reviewed violation: ${status}${consequenceApplied ? ` with consequence ${consequenceApplied}` : ""}`,
      beforeSummary: JSON.stringify({ status: violation.status }),
      afterSummary: JSON.stringify({ status, consequenceApplied }),
    });

    return NextResponse.json({
      success: true,
      violation: updatedViolation,
    });
  } catch (error) {
    console.error("Error reviewing violation:", error);
    return NextResponse.json(
      { error: "Internal server error while reviewing violation" },
      { status: 500 }
    );
  }
}
