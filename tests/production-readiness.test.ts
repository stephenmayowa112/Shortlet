import assert from "node:assert/strict";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { GET as healthGet } from "../app/api/health/route";
import { POST as holdPost } from "../app/api/bookings/hold/route";
import { GET as publicListingsGet } from "../app/api/listings/public/route";
import { GET as purgeGet } from "../app/api/identity-docs/purge/route";
import { GET as reconGet } from "../app/api/reconciliation/daily/route";
import {
  GET as whatsappWebhookGet,
  POST as whatsappWebhookPost,
} from "../app/api/whatsapp/webhook/route";
import { LivePaystackAdapter } from "../lib/adapters/payment-provider";
import { deliverOtpCode } from "../lib/adapters/otp-delivery";
import { validateProductionReadiness } from "../lib/config/env";
import { getRepositories, resetRepositoriesForTests } from "../lib/repositories";
import type { CompensationRecord, DisputeRecord, PartnerViolation } from "../lib/types";
import {
  authenticateSession,
  createServerSession,
  revokeAllUserSessions,
} from "../lib/security/session";
import { getRateLimiter } from "../lib/security/rate-limit";

async function runTests() {
  resetRepositoriesForTests();
  getRateLimiter().reset();

  const previousSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousSupabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(validateProductionReadiness().readiness.databaseMode, "not_configured");
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://shortlet-test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "local-test-service-role-key";
    assert.equal(validateProductionReadiness().readiness.databaseMode, "supabase_configured");
  } finally {
    if (previousSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousSupabaseUrl;
    if (previousSupabaseServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousSupabaseServiceKey;
  }

  // -------------------------------------------------------------------------
  // 1. /api/health liveness & gated detailed readiness
  // -------------------------------------------------------------------------
  const publicHealth = await healthGet(new NextRequest("http://localhost:3000/api/health"));
  assert.equal(publicHealth.status, 200);
  const publicJson = (await publicHealth.json()) as Record<string, unknown>;
  assert.equal(publicJson.status, "ok");
  assert.equal("missingCriticalSecrets" in publicJson, false, "Public health must not leak config diagnostics");

  const unauthDetailed = await healthGet(
    new NextRequest("http://localhost:3000/api/health?detailed=true")
  );
  assert.equal(unauthDetailed.status, 401, "Detailed readiness requires Super Admin MFA or cron secret");

  const repos = getRepositories();
  const protectionTimestamp = new Date().toISOString();
  const violation: PartnerViolation = {
    violationId: "VIOLATION-REPO-TEST",
    partnerUid: "partner-repo-test",
    partnerDisplayName: "Repository Test Partner",
    violationType: "double_booking_breach",
    severity: "major",
    description: "Test violation persistence",
    evidence: ["evidence-1"],
    reportedBy: "ops_repo_test",
    reportedByRole: "operational_admin",
    status: "pending",
    consequenceApplied: "none",
    createdAt: protectionTimestamp,
  };
  await repos.violations.saveViolation(violation);
  assert.deepEqual(await repos.violations.getViolation(violation.violationId), violation);
  assert.equal((await repos.violations.listByPartner(violation.partnerUid)).length, 1);
  violation.evidence.push("caller-mutation");
  const savedViolation = await repos.violations.getViolation(violation.violationId);
  savedViolation?.evidence.push("read-mutation");
  assert.deepEqual(
    (await repos.violations.getViolation(violation.violationId))?.evidence,
    ["evidence-1"]
  );

  const compensation: CompensationRecord = {
    compensationId: "COMP-REPO-TEST",
    bookingRef: "BOOKING-REPO-TEST",
    reason: "platform_failure",
    affectedParty: "guest",
    guestRefundKobo: 100,
    guestInconvenienceKobo: 25,
    agentCompensationKobo: 0,
    agentInconvenienceKobo: 0,
    totalCompensationKobo: 125,
    currency: "NGN",
    status: "proposed",
    proposedBy: "ops_repo_test",
    proposedAt: protectionTimestamp,
    createdAt: protectionTimestamp,
  };
  await repos.compensations.saveCompensation(compensation);
  assert.deepEqual(
    await repos.compensations.getCompensation(compensation.compensationId),
    compensation
  );
  await assert.rejects(
    repos.compensations.saveCompensation({
      ...compensation,
      compensationId: "COMP-REPO-INVALID",
      totalCompensationKobo: 99,
    }),
    /must equal the positive sum/
  );
  await assert.rejects(
    repos.compensations.saveCompensation({
      ...compensation,
      compensationId: "COMP-REPO-NEGATIVE",
      guestRefundKobo: -1,
      totalCompensationKobo: 24,
    }),
    /guestRefundKobo must be a non-negative safe integer/
  );

  const dispute: DisputeRecord = {
    disputeId: "DISPUTE-REPO-TEST",
    bookingRef: "BOOKING-REPO-TEST",
    listingId: "LISTING-REPO-TEST",
    disputeType: "property_condition",
    initiatedBy: "customer_repo_test",
    initiatedByRole: "customer",
    respondentUid: "partner-repo-test",
    respondentRole: "partner",
    summary: "Test dispute persistence",
    status: "submitted",
    priority: "low",
    evidence: [{
      evidenceId: "EVIDENCE-REPO-TEST",
      submittedBy: "customer_repo_test",
      submittedByRole: "customer",
      evidenceType: "statement",
      description: "Test evidence",
      submittedAt: protectionTimestamp,
    }],
    escalatedToSuperAdmin: false,
    createdAt: protectionTimestamp,
  };
  await repos.disputes.saveDispute(dispute);
  assert.deepEqual(await repos.disputes.getDispute(dispute.disputeId), dispute);
  assert.equal((await repos.disputes.listByBookingRef(dispute.bookingRef)).length, 1);
  const originalDisputeEvidence = dispute.evidence[0];
  assert.ok(originalDisputeEvidence);
  originalDisputeEvidence.description = "caller mutation";
  const savedDispute = await repos.disputes.getDispute(dispute.disputeId);
  if (savedDispute?.evidence[0]) savedDispute.evidence[0].description = "read mutation";
  assert.equal(
    (await repos.disputes.getDispute(dispute.disputeId))?.evidence[0]?.description,
    "Test evidence"
  );

  await repos.users.saveUser({
    uid: "sa_health",
    role: "super_admin",
    status: "active",
    displayName: "Super Admin",
    email: "sa@shortletconnect.ng",
    mfaEnforced: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  const mfaSess = createServerSession({
    uid: "sa_health",
    role: "super_admin",
    verifiedContact: "sa@shortletconnect.ng",
    mfaVerified: true,
  });

  const authDetailed = await healthGet(
    new NextRequest("http://localhost:3000/api/health?detailed=true", {
      headers: { authorization: `Bearer ${mfaSess.token}` },
    })
  );
  assert.equal(authDetailed.status, 200);
  const detailedJson = (await authDetailed.json()) as {
    readyForLiveMoney: boolean;
    missingCriticalSecrets: string[];
  };
  assert.equal(detailedJson.readyForLiveMoney, false, "Must honestly report missing live secrets in dev");
  assert.ok(detailedJson.missingCriticalSecrets.length > 0);
  console.log("PASS [integration:route-harness]: /api/health public liveness & MFA-gated readiness verified");

  // -------------------------------------------------------------------------
  // 2. Meta WhatsApp Cloud API webhook verification & HMAC-SHA256 ingestion
  // -------------------------------------------------------------------------
  const badChallenge = await whatsappWebhookGet(
    new NextRequest(
      "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345"
    )
  );
  assert.equal(badChallenge.status, 403);

  const okChallenge = await whatsappWebhookGet(
    new NextRequest(
      "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=dev_whatsapp_verify_token_local&hub.challenge=987654"
    )
  );
  assert.equal(okChallenge.status, 200);
  assert.equal(okChallenge.headers.get("content-type"), "text/plain; charset=utf-8");
  assert.equal(await okChallenge.text(), "987654");

  const inboundPayload = JSON.stringify({
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [{ wa_id: "2348091234567", profile: { name: "Tobi Guest" } }],
              messages: [
                {
                  id: "wamid.PROD_TEST_001",
                  from: "2348091234567",
                  type: "text",
                  text: {
                    body: "Hello Shortlet Connect, Listing ID: SC-APT-101, checking availability for Dec 20-23.",
                  },
                },
              ],
            },
          },
        ],
      },
    ],
  });

  // Invalid HMAC-SHA256 signature rejected with 401
  const badSigRes = await whatsappWebhookPost(
    new NextRequest("http://localhost:3000/api/whatsapp/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hub-signature-256": "sha256=deadbeef",
        "x-forwarded-for": "198.51.100.90",
      },
      body: inboundPayload,
    })
  );
  assert.equal(badSigRes.status, 401);

  const validSig =
    "sha256=" +
    crypto
      .createHmac("sha256", "dev_whatsapp_app_secret_local")
      .update(inboundPayload, "utf8")
      .digest("hex");

  const okWebhook = await whatsappWebhookPost(
    new NextRequest("http://localhost:3000/api/whatsapp/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hub-signature-256": validSig,
        "x-forwarded-for": "198.51.100.90",
      },
      body: inboundPayload,
    })
  );
  assert.equal(okWebhook.status, 200);
  const okData = (await okWebhook.json()) as {
    createdTicketRefs: string[];
    duplicatesIgnored: number;
  };
  assert.equal(okData.createdTicketRefs.length, 1);
  assert.equal(okData.duplicatesIgnored, 0);

  const savedTicket = await repos.tickets.getTicket(okData.createdTicketRefs[0]);
  assert.ok(savedTicket);
  assert.equal(savedTicket.listingId, "SC-APT-101");

  // Replayed webhook ignored cleanly
  const replayWebhook = await whatsappWebhookPost(
    new NextRequest("http://localhost:3000/api/whatsapp/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hub-signature-256": validSig,
        "x-forwarded-for": "198.51.100.90",
      },
      body: inboundPayload,
    })
  );
  assert.equal(replayWebhook.status, 200);
  const replayData = (await replayWebhook.json()) as {
    createdTicketRefs: string[];
    duplicatesIgnored: number;
  };
  assert.equal(replayData.createdTicketRefs.length, 0);
  assert.equal(replayData.duplicatesIgnored, 1);
  console.log("PASS [integration:route-harness]: Meta WhatsApp Cloud API challenge, HMAC-SHA256 & dedup verified");

  // -------------------------------------------------------------------------
  // 3. LivePaystackAdapter signature check & OTP fail-closed production check
  // -------------------------------------------------------------------------
  const liveAdapter = new LivePaystackAdapter("sk_live_test_signing_key_1234567890", "live");
  const sampleBody = JSON.stringify({ event: "charge.success", data: { reference: "REF-1" } });
  const expectedSig = crypto
    .createHmac("sha512", "sk_live_test_signing_key_1234567890")
    .update(sampleBody, "utf8")
    .digest("hex");
  assert.equal(liveAdapter.verifyWebhookSignature(sampleBody, expectedSig), true);
  assert.equal(liveAdapter.verifyWebhookSignature(sampleBody + " ", expectedSig), false);

  const prevEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const prodDelivery = await deliverOtpCode({
      contact: "+2348090001234",
      channel: "sms",
      code: "123456",
      purpose: "customer_bookings",
    });
    assert.equal(
      prodDelivery.delivered,
      false,
      "OTP delivery MUST fail closed in production when SMS/Email API keys are unconfigured"
    );
    const readiness = validateProductionReadiness();
    assert.equal(readiness.readyForLiveMoney, false);
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
  }
  console.log("PASS [unit]: LivePaystackAdapter HMAC-SHA512 & OTP fail-closed production guard verified");

  // -------------------------------------------------------------------------
  // 4. Server-authoritative booking hold pricing & fail-closed listing check
  // -------------------------------------------------------------------------
  resetRepositoriesForTests({ seedDemo: true });
  getRateLimiter().reset();

  const tamperedHoldRes = await holdPost(
    new NextRequest("http://localhost:3000/api/bookings/hold", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.91",
      },
      body: JSON.stringify({
        listingId: "SC-APT-101",
        category: "apartment",
        startIso: "2026-12-20T14:00:00.000Z",
        endIso: "2026-12-21T12:00:00.000Z",
        quantity: 1,
        unitRateKobo: 100, // Client tries to tamper rate to ₦1
        cautionFeeKobo: 0, // Client tries to waive caution fee
        bookingRef: "BK-TAMPER-001",
      }),
    })
  );
  assert.equal(tamperedHoldRes.status, 200);
  const tamperedHoldJson = (await tamperedHoldRes.json()) as {
    holdAcquired: boolean;
    quote: {
      rentalPrincipalKobo: number;
      cautionFeeKobo: number;
      serviceChargeKobo: number;
    };
  };
  assert.equal(tamperedHoldJson.holdAcquired, true);
  assert.equal(
    tamperedHoldJson.quote.rentalPrincipalKobo,
    28_000_000,
    "Server MUST override client unitRateKobo with stored approved listing rate (₦280,000)"
  );
  assert.equal(
    tamperedHoldJson.quote.cautionFeeKobo,
    10_000_000,
    "Server MUST override client cautionFeeKobo with stored approved listing caution (₦100,000)"
  );
  assert.equal(tamperedHoldJson.quote.serviceChargeKobo, 3_000_000);

  const prevProdEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const unknownListingHold = await holdPost(
      new NextRequest("http://localhost:3000/api/bookings/hold", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.92",
        },
        body: JSON.stringify({
          listingId: "SC-UNKNOWN-999",
          category: "apartment",
          startIso: "2026-12-22T14:00:00.000Z",
          endIso: "2026-12-23T12:00:00.000Z",
          quantity: 1,
          unitRateKobo: 5_000_000,
          cautionFeeKobo: 0,
          bookingRef: "BK-UNKNOWN-999",
        }),
      })
    );
    assert.equal(
      unknownListingHold.status,
      404,
      "Production booking hold MUST fail closed for unknown/unapproved listings"
    );
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevProdEnv;
  }
  console.log("PASS [integration:route-harness]: Booking hold overrides tampered rates & fails closed in production");

  // -------------------------------------------------------------------------
  // 5. Public listings API returns approved-only listings with zero private leaks
  // -------------------------------------------------------------------------
  const publicListingsRes = await publicListingsGet();
  assert.equal(publicListingsRes.status, 200);
  const publicListingsJson = (await publicListingsRes.json()) as {
    listings: Array<Record<string, unknown>>;
  };
  assert.ok(publicListingsJson.listings.length > 0);
  for (const item of publicListingsJson.listings) {
    assert.equal(item.status, "approved");
    assert.equal("exactBuildingNumber" in item, false);
    assert.equal("legalOwnerPrivateContact" in item, false);
    assert.equal("propertyManagerPhone" in item, false);
  }
  console.log("PASS [integration:route-harness]: /api/listings/public returns approved-only listings without private fields");

  // -------------------------------------------------------------------------
  // 6. Vercel CRON_SECRET Bearer authentication on daily crons
  // -------------------------------------------------------------------------
  const prevCronSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "test_vercel_cron_secret_32_chars_min_1234";
  try {
    const unauthorizedPurge = await purgeGet(
      new NextRequest("http://localhost:3000/api/identity-docs/purge")
    );
    assert.equal(unauthorizedPurge.status, 401);

    const wrongBearerRecon = await reconGet(
      new NextRequest("http://localhost:3000/api/reconciliation/daily", {
        headers: { authorization: "Bearer wrong_secret" },
      })
    );
    assert.equal(wrongBearerRecon.status, 401);

    const authorizedPurge = await purgeGet(
      new NextRequest("http://localhost:3000/api/identity-docs/purge", {
        headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      })
    );
    assert.equal(authorizedPurge.status, 200);

    const authorizedRecon = await reconGet(
      new NextRequest("http://localhost:3000/api/reconciliation/daily", {
        headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      })
    );
    assert.equal(authorizedRecon.status, 200);
    const reconJson = (await authorizedRecon.json()) as { triggeredBy: string };
    assert.equal(reconJson.triggeredBy, "scheduled_cron");
  } finally {
    if (prevCronSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = prevCronSecret;
    }
  }
  console.log("PASS [integration:route-harness]: Vercel CRON_SECRET Bearer auth verified on daily cron endpoints");

  // -------------------------------------------------------------------------
  // 7. Cross-instance portable HMAC-SHA256 session authentication & revocation
  // -------------------------------------------------------------------------
  const prevSessionSecret = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = "test_cross_instance_session_secret_64_hex_chars_0001";
  try {
    const activeRepos = getRepositories();
    await activeRepos.users.saveUser({
      uid: "cust_serverless_01",
      role: "customer",
      status: "active",
      displayName: "Serverless Guest",
      email: "guest_serverless@shortletconnect.ng",
      phone: "+2348091112233",
      mfaEnforced: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const issued = createServerSession({
      uid: "cust_serverless_01",
      role: "customer",
      verifiedContact: "+2348091112233",
      mfaVerified: false,
    });

    // Simulate cold-start / different Vercel serverless instance (empty in-memory session Map)
    (globalThis as Record<string, unknown>).__shortletSessionStore = new Map();

    const coldStartAuth = await authenticateSession(issued.token);
    assert.equal(coldStartAuth.ok, true, "Signed session token MUST survive serverless instance hops");
    if (coldStartAuth.ok) {
      assert.equal(coldStartAuth.session.uid, "cust_serverless_01");
      assert.equal(coldStartAuth.session.verifiedContact, "+2348091112233");
    }

    // Tampered token payload MUST be rejected
    const [sid, payloadB64, sig] = issued.token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        sid,
        uid: "cust_serverless_01",
        role: "super_admin",
        vc: "+2348091112233",
        mfa: true,
        iat: Date.now(),
        exp: Date.now() + 60_000,
      }),
      "utf8"
    ).toString("base64url");
    const tamperedAuth = await authenticateSession(`${sid}.${tamperedPayload}.${sig}`);
    assert.equal(tamperedAuth.ok, false, "Tampered signed token MUST be rejected");

    // Account suspension MUST still immediately revoke cross-instance signed token
    await activeRepos.users.saveUser({
      uid: "cust_serverless_01",
      role: "customer",
      status: "suspended",
      displayName: "Serverless Guest",
      email: "guest_serverless@shortletconnect.ng",
      phone: "+2348091112233",
      mfaEnforced: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const suspendedAuth = await authenticateSession(issued.token);
    assert.equal(suspendedAuth.ok, false);
    if (!suspendedAuth.ok) {
      assert.equal(suspendedAuth.code, "ACCOUNT_SUSPENDED");
    }
    revokeAllUserSessions("cust_serverless_01");
  } finally {
    if (prevSessionSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = prevSessionSecret;
    }
  }
  console.log("PASS [unit]: Cross-instance HMAC-SHA256 session validation, tamper rejection & suspension check verified");

  console.log("ALL PRODUCTION READINESS TESTS PASSED.");
}

runTests().catch((err) => {
  console.error("PRODUCTION READINESS TEST FAILURE:", err);
  process.exit(1);
});
