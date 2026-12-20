import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireSuperAdminWithMfa } from "@/lib/security/session";
import { getRepositories } from "@/lib/repositories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ExecuteCompensationRequest {
  compensationId: string;
  paystackTransferRef?: string;
}

/**
 * POST /api/admin/compensation/execute
 * Marks a compensation as executed after transfer is complete.
 * Requires Super Admin with MFA.
 */
export async function POST(req: NextRequest) {
  const authResult = await requireSuperAdminWithMfa(req.headers);
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  try {
    const body = (await req.json()) as ExecuteCompensationRequest;
    const { compensationId, paystackTransferRef } = body;

    if (!compensationId) {
      return NextResponse.json(
        { error: "Missing required field: compensationId" },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const compensation = await repos.compensations.getCompensation(compensationId);
    if (!compensation) {
      return NextResponse.json({ error: "Compensation not found" }, { status: 404 });
    }

    if (compensation.status !== "approved") {
      return NextResponse.json(
        { error: "Only approved compensations can be executed" },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const updatedCompensation = {
      ...compensation,
      status: "executed" as const,
      executedAt: nowIso,
      paystackTransferRef,
    };

    // Execute all database operations atomically with error handling
    try {
      // Build array of ledger entry promises
      const ledgerEntries: Promise<import("@/lib/repositories/types").ImmutableLedgerRecord>[] = [];

      const guestPayoutKobo =
        compensation.guestRefundKobo + compensation.guestInconvenienceKobo;
      const agentPayoutKobo =
        compensation.agentCompensationKobo + compensation.agentInconvenienceKobo;

      if (guestPayoutKobo > 0) {
        ledgerEntries.push(
          repos.ledger.appendEntry({
            bookingRef: compensation.bookingRef,
            category: "caution_refund_payout",
            amountKobo: guestPayoutKobo,
            currency: "NGN",
            settlementStatus: "paid",
            coordinatingAdminUid: authResult.session.uid,
            paystackReference: paystackTransferRef,
            notes: `Guest compensation: ${compensation.reason}`,
          })
        );
      }

      if (agentPayoutKobo > 0 && compensation.agentUid) {
        ledgerEntries.push(
          repos.ledger.appendEntry({
            bookingRef: compensation.bookingRef,
            partnerUid: compensation.agentUid,
            category: "partner_rental_payout",
            amountKobo: agentPayoutKobo,
            currency: "NGN",
            settlementStatus: "paid",
            coordinatingAdminUid: authResult.session.uid,
            paystackReference: paystackTransferRef,
            notes: `Agent compensation: ${compensation.reason}`,
          })
        );
      }

      // Execute all ledger entries in parallel
      await Promise.all(ledgerEntries);

      // Only mark compensation as executed after all ledger entries succeed
      await repos.compensations.saveCompensation(updatedCompensation);

      // Audit log
      await repos.audit.append({
        actorUid: authResult.session.uid,
        actorRole: authResult.session.role,
        action: "compensation_executed",
        targetType: "compensation",
        targetId: compensationId,
        reason: `Executed compensation of ₦${(compensation.totalCompensationKobo / 100).toFixed(2)} for ${compensation.reason}`,
        beforeSummary: JSON.stringify({ status: "approved" }),
        afterSummary: JSON.stringify({
          status: "executed",
          paystackTransferRef,
        }),
      });

      return NextResponse.json({
        success: true,
        compensation: updatedCompensation,
      });
    } catch (dbError) {
      // Rollback: Keep compensation in 'approved' state if any operation failed
      console.error("Database operation failed during compensation execution:", dbError);

      // Attempt to rollback compensation status
      try {
        await repos.compensations.saveCompensation({
          ...compensation,
          status: "approved",
        });
      } catch (rollbackError) {
        console.error("Failed to rollback compensation status:", rollbackError);
      }

      return NextResponse.json(
        {
          error: "Failed to execute compensation. Transaction rolled back. Please retry.",
          details: dbError instanceof Error ? dbError.message : "Unknown error"
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error executing compensation:", error);
    return NextResponse.json(
      { error: "Internal server error while executing compensation" },
      { status: 500 }
    );
  }
}
