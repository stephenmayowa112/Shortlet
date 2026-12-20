import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditLogEntry,
  BookingRecord,
  BookingStatus,
  CompensationRecord,
  DisputeRecord,
  EnquiryTicket,
  ListingCategory,
  PartnerProfile,
  PartnerViolation,
  PrivateListingRecord,
  PublicListing,
  SupportIssue,
  SystemConfig,
} from "@/lib/types";
import { expandDeterministicSlotIds } from "@/lib/repositories/firestore-availability-repo";
import { validatePartnerBankDetails } from "@/lib/domain/banks";
import type {
  AppendLedgerInput,
  AuditRepository,
  BookingsRepository,
  ConfigRepository,
  CompensationsRepository,
  DisputesRepository,
  HoldRequest,
  HoldResult,
  IdentityDocsRepository,
  ImmutableLedgerRecord,
  LedgerRepository,
  ListingsRepository,
  PartnersRepository,
  PaymentConfirmationResult,
  PaymentsRepository,
  RepositoryBundle,
  StoredIdentityDocument,
  StoredPaymentRecord,
  StoredUserAccount,
  SupportIssuesRepository,
  TicketsRepository,
  UsersRepository,
  ViolationsRepository,
} from "@/lib/repositories/types";

type DbRow = Record<string, unknown>;

const DEFAULT_CONFIG: SystemConfig = {
  operationalAdminCap: 10,
  serviceChargeUnitKobo: 3_000_000,
  adminSplitKobo: 1_000_000,
  founderSplitKobo: 1_000_000,
  adsOpsSplitKobo: 1_000_000,
  carPartialDayCutoffHours: 24,
  roundRobinEnabled: true,
  videoWatermarkEnabled: process.env.VIDEO_WATERMARK_ENABLED === "true",
  identityDocRetentionDays: 365,
  officialWhatsAppNumber: process.env.NEXT_PUBLIC_OFFICIAL_WHATSAPP_NUMBER ?? "2348090001234",
  updatedAt: new Date().toISOString(),
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString("hex")}`;
}

function requireSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function checkError(error: { message: string; code?: string } | null): void {
  if (error) {
    throw new Error(`Supabase request failed${error.code ? ` (${error.code})` : ""}: ${error.message}`);
  }
}

function record(value: unknown): DbRow {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Supabase returned an invalid database record.");
  }
  return value as DbRow;
}

function text(row: DbRow, key: string): string {
  const value = row[key];
  if (typeof value !== "string") {
    throw new Error(`Supabase record is missing string field ${key}.`);
  }
  return value;
}

function optionalText(row: DbRow, key: string): string | undefined {
  const value = row[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numberValue(row: DbRow, key: string): number {
  const value = typeof row[key] === "string" ? Number(row[key]) : row[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new Error(`Supabase returned an invalid or unsafe integer for ${key}.`);
  }
  return value;
}

function optionalNumber(row: DbRow, key: string): number | undefined {
  return row[key] === null || row[key] === undefined ? undefined : numberValue(row, key);
}

function optionalDecimal(row: DbRow, key: string): number | undefined {
  if (row[key] === null || row[key] === undefined) return undefined;
  const value = Number(row[key]);
  if (!Number.isFinite(value)) throw new Error(`Supabase returned an invalid number for ${key}.`);
  return value;
}

function booleanValue(row: DbRow, key: string): boolean {
  if (typeof row[key] !== "boolean") {
    throw new Error(`Supabase record is missing boolean field ${key}.`);
  }
  return row[key];
}

function stringArray(row: DbRow, key: string): string[] {
  const value = row[key];
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`Supabase record is missing string array field ${key}.`);
  }
  return value;
}

function jsonObject<T>(value: unknown): T | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as T;
}

function jsonArray<T>(value: unknown): T | undefined {
  return Array.isArray(value) ? (value as T) : undefined;
}

function dateText(row: DbRow, key: string): string {
  const value = row[key];
  if (typeof value !== "string") {
    throw new Error(`Supabase record is missing timestamp field ${key}.`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Supabase returned an invalid timestamp for ${key}.`);
  }
  return parsed.toISOString();
}

function integerKobo(value: number, field: string, allowNegative = false): number {
  if (!Number.isSafeInteger(value) || (!allowNegative && value < 0)) {
    throw new Error(`${field} must be a ${allowNegative ? "safe integer" : "non-negative safe integer"} in kobo.`);
  }
  return value;
}

function encryptionKey(): Buffer {
  const hex = process.env.MFA_ENCRYPTION_KEY?.trim() ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error("MFA_ENCRYPTION_KEY must be configured as 64 hexadecimal characters.");
  }
  return Buffer.from(hex, "hex");
}

function encryptMfaSecret(secret: string | undefined): string | null {
  if (!secret) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return `v1:${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${ciphertext.toString("hex")}`;
}

function decryptMfaSecret(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const [version, ivHex, tagHex, ciphertextHex] = value.split(":");
  if (version !== "v1" || !ivHex || !tagHex || !ciphertextHex) {
    throw new Error("Stored MFA secret has an unsupported encrypted format.");
  }
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    throw new Error("Could not decrypt stored MFA secret.", { cause: error });
  }
}

function dbRange(category: ListingCategory, startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
    throw new Error("Invalid time range: endIso must be strictly after startIso.");
  }
  if (category === "apartment") {
    const rangeStart = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
    const rangeEnd = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
    if (rangeEnd <= rangeStart) throw new Error("Apartment stays require at least 1 full night.");
    return { start: new Date(rangeStart).toISOString(), end: new Date(rangeEnd).toISOString() };
  }
  const bucketMs = (category === "boat" ? 2 : 1) * 60 * 60 * 1000;
  const rangeStart = Math.floor(start.getTime() / bucketMs) * bucketMs;
  const rangeEnd = Math.ceil(end.getTime() / bucketMs) * bucketMs;
  return { start: new Date(rangeStart).toISOString(), end: new Date(rangeEnd).toISOString() };
}

function mapUser(row: DbRow): StoredUserAccount {
  return {
    uid: text(row, "uid"),
    role: text(row, "role") as StoredUserAccount["role"],
    status: text(row, "status") as StoredUserAccount["status"],
    displayName: text(row, "display_name"),
    email: text(row, "email"),
    phone: optionalText(row, "phone"),
    mfaEnforced: booleanValue(row, "mfa_enforced"),
    totpSecretBase32: decryptMfaSecret(row.totp_secret_enc),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapPrivateListing(row: DbRow, secrets?: DbRow | null): PrivateListingRecord {
  const legalOwnerName = secrets ? optionalText(secrets, "legal_owner_name") : undefined;
  const legalOwnerPhone = secrets ? optionalText(secrets, "legal_owner_phone") : undefined;
  const legalOwnerEmail = secrets ? optionalText(secrets, "legal_owner_email") : undefined;
  return {
    listingId: text(row, "listing_id"),
    originatorUid: text(row, "partner_uid"),
    originatorDisplayName: text(row, "originator_display_name"),
    designatedAgentUid: optionalText(row, "designated_agent_uid"),
    category: text(row, "category") as ListingCategory,
    status: text(row, "status") as PrivateListingRecord["status"],
    title: text(row, "title"),
    summary: text(row, "summary"),
    city: text(row, "city"),
    area: text(row, "area"),
    safeStreetLabel: optionalText(row, "safe_street_label"),
    exactBuildingNumber: secrets ? optionalText(secrets, "exact_building_number") : undefined,
    propertyManagerPhone: secrets ? optionalText(secrets, "property_manager_phone") : undefined,
    vehicleOrVesselIdentifier: optionalText(row, "vehicle_or_vessel_identifier"),
    authorityEvidenceNote: optionalText(row, "authority_evidence_note"),
    rateKobo: numberValue(row, "rate_kobo"),
    cautionFeeKobo: numberValue(row, "caution_fee_kobo"),
    rentalBasis: text(row, "rental_basis") as PrivateListingRecord["rentalBasis"],
    featureIds: stringArray(row, "feature_ids"),
    rules: jsonObject(row.rules),
    specs: jsonObject(row.specs),
    watermarkedPhotos: stringArray(row, "watermarked_photos"),
    privateOriginalMediaRefs: stringArray(row, "private_original_media_refs"),
    watermarkedVideoUrl: optionalText(row, "watermarked_video_url"),
    duplicateFlagIds: stringArray(row, "duplicate_flag_refs"),
    verifiedPropertyBadge: booleanValue(row, "verified_property_badge"),
    legalOwnerPrivateContact:
      legalOwnerName && legalOwnerPhone
        ? { name: legalOwnerName, phone: legalOwnerPhone, email: legalOwnerEmail }
        : undefined,
    ownershipClaimStatus: optionalText(row, "ownership_claim_status") as
      | PrivateListingRecord["ownershipClaimStatus"]
      | undefined,
    averageRating: optionalDecimal(row, "average_rating"),
    reviewCount: optionalNumber(row, "review_count"),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapPublicListing(row: DbRow): PublicListing {
  return {
    listingId: text(row, "listing_id"),
    category: text(row, "category") as ListingCategory,
    status: "approved",
    title: text(row, "title"),
    summary: text(row, "summary"),
    city: text(row, "city"),
    area: text(row, "area"),
    safeStreetLabel: optionalText(row, "safe_street_label"),
    rateKobo: numberValue(row, "rate_kobo"),
    rentalBasis: text(row, "rental_basis") as PublicListing["rentalBasis"],
    cautionFeeKobo: numberValue(row, "caution_fee_kobo"),
    currency: "NGN",
    originatorPartnerId: text(row, "originator_partner_uid"),
    originatorDisplayName: text(row, "originator_display_name"),
    verifiedPropertyBadge: booleanValue(row, "verified_property_badge"),
    watermarkedPhotos: stringArray(row, "watermarked_photos"),
    watermarkedVideoUrl: optionalText(row, "watermarked_video_url"),
    featureIds: stringArray(row, "feature_ids"),
    rules: jsonObject(row.rules),
    specs: jsonObject(row.specs),
    averageRating: optionalDecimal(row, "average_rating"),
    reviewCount: numberValue(row, "review_count"),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapBooking(row: DbRow): BookingRecord {
  const history = jsonArray<BookingRecord["statusHistory"]>(row.status_history) ?? [];
  return {
    bookingRef: text(row, "booking_ref"),
    listingId: text(row, "listing_id"),
    listingTitle: text(row, "listing_title"),
    category: text(row, "category") as ListingCategory,
    customerUid: optionalText(row, "customer_uid"),
    customerContact: text(row, "customer_contact"),
    customerName: text(row, "customer_name"),
    assignedAdminUid: optionalText(row, "assigned_admin_uid"),
    partnerUid: optionalText(row, "partner_uid"),
    startIso: dateText(row, "start_at"),
    endIso: dateText(row, "end_at"),
    units: numberValue(row, "units"),
    rentalPrincipalKobo: numberValue(row, "rental_principal_kobo"),
    serviceChargeKobo: numberValue(row, "service_charge_kobo"),
    cautionFeeKobo: numberValue(row, "caution_fee_kobo"),
    extrasKobo: numberValue(row, "extras_kobo"),
    customerTotalKobo: numberValue(row, "customer_total_kobo"),
    currency: "NGN",
    status: text(row, "status") as BookingStatus,
    paymentReference: optionalText(row, "paystack_reference"),
    paymentVerified: booleanValue(row, "payment_verified"),
    checkedInAtIso: optionalText(row, "checked_in_at"),
    autoCheckedIn: booleanValue(row, "auto_checked_in"),
    issueWindowClosesAtIso: optionalText(row, "issue_window_closes_at"),
    payoutStatus: optionalText(row, "payout_status") as BookingRecord["payoutStatus"],
    payoutReleasedAtIso: optionalText(row, "payout_released_at"),
    payoutTransferRef: optionalText(row, "payout_transfer_ref"),
    payoutApproverUid: optionalText(row, "payout_approver_uid"),
    cautionDepositStatus: text(row, "caution_deposit_status") as BookingRecord["cautionDepositStatus"],
    cautionDeductionKobo: optionalNumber(row, "caution_deduction_kobo"),
    cautionRefundRef: optionalText(row, "caution_refund_ref"),
    cautionApproverUid: optionalText(row, "caution_approver_uid"),
    statusHistory: history,
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function bookingToRow(booking: BookingRecord): DbRow {
  for (const [field, value] of Object.entries({
    rentalPrincipalKobo: booking.rentalPrincipalKobo,
    serviceChargeKobo: booking.serviceChargeKobo,
    cautionFeeKobo: booking.cautionFeeKobo,
    extrasKobo: booking.extrasKobo,
    customerTotalKobo: booking.customerTotalKobo,
    cautionDeductionKobo: booking.cautionDeductionKobo,
  })) {
    if (value !== undefined) integerKobo(value, field);
  }
  return {
    booking_ref: booking.bookingRef,
    listing_id: booking.listingId,
    listing_title: booking.listingTitle,
    category: booking.category,
    customer_uid: booking.customerUid ?? null,
    customer_name: booking.customerName,
    customer_contact: booking.customerContact.trim().toLowerCase(),
    assigned_admin_uid: booking.assignedAdminUid ?? null,
    partner_uid: booking.partnerUid ?? null,
    start_at: booking.startIso,
    end_at: booking.endIso,
    units: booking.units,
    status: booking.status,
    rental_principal_kobo: booking.rentalPrincipalKobo,
    service_charge_kobo: booking.serviceChargeKobo,
    caution_fee_kobo: booking.cautionFeeKobo,
    extras_kobo: booking.extrasKobo,
    customer_total_kobo: booking.customerTotalKobo,
    currency: booking.currency,
    payment_verified: booking.paymentVerified,
    paystack_reference: booking.paymentReference ?? null,
    checked_in_at: booking.checkedInAtIso ?? null,
    auto_checked_in: booking.autoCheckedIn ?? false,
    issue_window_closes_at: booking.issueWindowClosesAtIso ?? null,
    payout_status: booking.payoutStatus ?? "pending",
    payout_released_at: booking.payoutReleasedAtIso ?? null,
    payout_transfer_ref: booking.payoutTransferRef ?? null,
    payout_approver_uid: booking.payoutApproverUid ?? null,
    caution_deposit_status: booking.cautionDepositStatus,
    caution_deduction_kobo: booking.cautionDeductionKobo ?? null,
    caution_refund_ref: booking.cautionRefundRef ?? null,
    caution_approver_uid: booking.cautionApproverUid ?? null,
    status_history: booking.statusHistory,
    created_at: booking.createdAt,
    updated_at: booking.updatedAt,
  };
}

function mapPayment(row: DbRow): StoredPaymentRecord {
  return {
    paymentReference: text(row, "payment_reference"),
    bookingRef: text(row, "booking_ref"),
    expectedAmountKobo: numberValue(row, "expected_amount_kobo"),
    paidAmountKobo: optionalNumber(row, "paid_amount_kobo"),
    currency: "NGN",
    status: text(row, "status") as StoredPaymentRecord["status"],
    verifiedAtIso: optionalText(row, "verified_at"),
    gatewayEventIds: stringArray(row, "gateway_event_ids"),
    createdAt: dateText(row, "created_at"),
  };
}

function mapLedger(row: DbRow): ImmutableLedgerRecord {
  return {
    entryId: text(row, "entry_id"),
    bookingRef: text(row, "booking_ref"),
    partnerUid: optionalText(row, "partner_uid"),
    category: text(row, "category") as ImmutableLedgerRecord["category"],
    amountKobo: numberValue(row, "amount_kobo"),
    currency: "NGN",
    settlementStatus: text(row, "settlement_status") as ImmutableLedgerRecord["settlementStatus"],
    coordinatingAdminUid: optionalText(row, "coordinating_admin_uid"),
    paystackReference: optionalText(row, "paystack_reference"),
    reversesEntryId: optionalText(row, "reverses_entry_id"),
    notes: optionalText(row, "notes"),
    createdAt: dateText(row, "created_at"),
  };
}

function mapPartner(row: DbRow): PartnerProfile {
  return {
    ownerUid: text(row, "partner_uid"),
    partnerType: text(row, "business_type") as PartnerProfile["partnerType"],
    legalName: text(row, "legal_name"),
    agencyName: optionalText(row, "agency_name"),
    displayAttribution: text(row, "display_attribution"),
    email: text(row, "email"),
    phone: text(row, "phone"),
    channelVerified: booleanValue(row, "channel_verified"),
    idType: text(row, "id_type") as PartnerProfile["idType"],
    privateIdDocRef: text(row, "private_id_doc_ref"),
    bankDetails: {
      bankName: text(row, "bank_name"),
      bankCode: text(row, "bank_code"),
      accountNumber: text(row, "account_number").trim(),
      accountName: text(row, "account_name"),
      paystackRecipientCode: optionalText(row, "paystack_recipient_code"),
    },
    paystackRecipientCode: optionalText(row, "paystack_recipient_code"),
    verificationStatus: text(row, "verification_status") as PartnerProfile["verificationStatus"],
    reviewNotes: optionalText(row, "notes"),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapTicket(row: DbRow): EnquiryTicket {
  return {
    ticketRef: text(row, "ticket_ref"),
    listingId: optionalText(row, "listing_id"),
    listingTitle: optionalText(row, "listing_title"),
    customerContact: text(row, "customer_contact"),
    customerName: text(row, "customer_name"),
    assignedAdminUid: text(row, "assigned_admin_uid"),
    assignedAdminName: optionalText(row, "assigned_admin_name"),
    status: text(row, "status") as EnquiryTicket["status"],
    lastMessageText: text(row, "last_message_text"),
    internalNotes: text(row, "internal_notes"),
    messages: jsonArray<EnquiryTicket["messages"]>(row.messages) ?? [],
    providerMessageIds: stringArray(row, "provider_message_ids"),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapSupportIssue(row: DbRow): SupportIssue {
  return {
    issueId: text(row, "issue_id"),
    bookingRef: text(row, "booking_ref"),
    listingId: text(row, "listing_id"),
    reportedByUid: optionalText(row, "reported_by_uid"),
    reportedByRole: optionalText(row, "reported_by_role") as SupportIssue["reportedByRole"],
    assignedAdminUid: optionalText(row, "assigned_admin_uid"),
    severity: text(row, "severity") as SupportIssue["severity"],
    summary: text(row, "summary"),
    status: text(row, "status") as SupportIssue["status"],
    resolutionNotes: optionalText(row, "resolution_notes"),
    createdAt: dateText(row, "created_at"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapAudit(row: DbRow): AuditLogEntry {
  return {
    logId: text(row, "log_id"),
    actorUid: text(row, "actor_uid"),
    actorRole: text(row, "actor_role") as AuditLogEntry["actorRole"],
    action: text(row, "action"),
    targetType: text(row, "target_type"),
    targetId: text(row, "target_id"),
    reason: text(row, "reason"),
    beforeSummary: optionalText(row, "before_summary"),
    afterSummary: optionalText(row, "after_summary"),
    createdAt: dateText(row, "created_at"),
  };
}

function mapIdentityDoc(row: DbRow): StoredIdentityDocument {
  return {
    docId: text(row, "doc_id"),
    partnerUid: text(row, "partner_uid"),
    idType: text(row, "id_type") as StoredIdentityDocument["idType"],
    mimeType: text(row, "mime_type") as StoredIdentityDocument["mimeType"],
    byteSize: numberValue(row, "byte_size"),
    encryptedStorageKey: text(row, "encrypted_storage_key"),
    ivHex: text(row, "iv_hex"),
    authTagHex: text(row, "auth_tag_hex"),
    retainUntilIso: dateText(row, "retain_until"),
    deletedAtIso: optionalText(row, "deleted_at"),
    uploadedAt: dateText(row, "uploaded_at"),
  };
}

function mapConfig(row: DbRow): SystemConfig {
  return {
    operationalAdminCap: numberValue(row, "operational_admin_cap"),
    serviceChargeUnitKobo: numberValue(row, "service_charge_unit_kobo"),
    adminSplitKobo: numberValue(row, "admin_split_kobo"),
    founderSplitKobo: numberValue(row, "founder_split_kobo"),
    adsOpsSplitKobo: numberValue(row, "ads_ops_split_kobo"),
    carPartialDayCutoffHours: numberValue(row, "car_partial_day_cutoff_hours"),
    roundRobinEnabled: booleanValue(row, "round_robin_enabled"),
    videoWatermarkEnabled: booleanValue(row, "video_watermark_enabled"),
    identityDocRetentionDays: numberValue(row, "identity_doc_retention_days"),
    officialWhatsAppNumber: text(row, "official_whatsapp_number"),
    updatedAt: dateText(row, "updated_at"),
  };
}

function mapViolation(row: DbRow): PartnerViolation {
  return {
    violationId: text(row, "violation_id"),
    partnerUid: text(row, "partner_uid"),
    partnerDisplayName: text(row, "partner_display_name"),
    violationType: text(row, "violation_type") as PartnerViolation["violationType"],
    severity: text(row, "severity") as PartnerViolation["severity"],
    bookingRef: optionalText(row, "booking_ref"),
    listingId: optionalText(row, "listing_id"),
    description: text(row, "description"),
    evidence: stringArray(row, "evidence"),
    reportedBy: text(row, "reported_by"),
    reportedByRole: text(row, "reported_by_role") as PartnerViolation["reportedByRole"],
    status: text(row, "status") as PartnerViolation["status"],
    investigationNotes: optionalText(row, "investigation_notes"),
    investigatedBy: optionalText(row, "investigated_by"),
    consequenceApplied: text(row, "consequence_applied") as PartnerViolation["consequenceApplied"],
    consequenceReason: optionalText(row, "consequence_reason"),
    suspensionStartIso: optionalText(row, "suspension_start"),
    suspensionEndIso: optionalText(row, "suspension_end"),
    appealSubmittedAt: optionalText(row, "appeal_submitted_at"),
    appealReason: optionalText(row, "appeal_reason"),
    appealDecision: optionalText(row, "appeal_decision") as PartnerViolation["appealDecision"],
    appealResolvedAt: optionalText(row, "appeal_resolved_at"),
    appealResolvedBy: optionalText(row, "appeal_resolved_by"),
    createdAt: dateText(row, "created_at"),
    resolvedAt: optionalText(row, "resolved_at"),
    resolvedBy: optionalText(row, "resolved_by"),
  };
}

function mapCompensation(row: DbRow): CompensationRecord {
  return {
    compensationId: text(row, "compensation_id"),
    bookingRef: text(row, "booking_ref"),
    reason: text(row, "reason") as CompensationRecord["reason"],
    affectedParty: text(row, "affected_party") as CompensationRecord["affectedParty"],
    guestUid: optionalText(row, "guest_uid"),
    agentUid: optionalText(row, "agent_uid"),
    ownerUid: optionalText(row, "owner_uid"),
    guestRefundKobo: numberValue(row, "guest_refund_kobo"),
    guestInconvenienceKobo: numberValue(row, "guest_inconvenience_kobo"),
    agentCompensationKobo: numberValue(row, "agent_compensation_kobo"),
    agentInconvenienceKobo: numberValue(row, "agent_inconvenience_kobo"),
    totalCompensationKobo: numberValue(row, "total_compensation_kobo"),
    currency: "NGN",
    status: text(row, "status") as CompensationRecord["status"],
    proposedBy: text(row, "proposed_by"),
    proposedAt: dateText(row, "proposed_at"),
    approvedBy: optionalText(row, "approved_by"),
    approvedAt: optionalText(row, "approved_at"),
    executedAt: optionalText(row, "executed_at"),
    paystackTransferRef: optionalText(row, "paystack_transfer_ref"),
    rejectionReason: optionalText(row, "rejection_reason"),
    createdAt: dateText(row, "created_at"),
  };
}

function mapDispute(row: DbRow): DisputeRecord {
  return {
    disputeId: text(row, "dispute_id"),
    bookingRef: text(row, "booking_ref"),
    listingId: text(row, "listing_id"),
    disputeType: text(row, "dispute_type") as DisputeRecord["disputeType"],
    initiatedBy: text(row, "initiated_by"),
    initiatedByRole: text(row, "initiated_by_role") as DisputeRecord["initiatedByRole"],
    respondentUid: text(row, "respondent_uid"),
    respondentRole: text(row, "respondent_role") as DisputeRecord["respondentRole"],
    summary: text(row, "summary"),
    status: text(row, "status") as DisputeRecord["status"],
    priority: text(row, "priority") as DisputeRecord["priority"],
    assignedInvestigatorUid: optionalText(row, "assigned_investigator_uid"),
    evidence: jsonArray<DisputeRecord["evidence"]>(row.evidence) ?? [],
    evidenceDeadlineIso: optionalText(row, "evidence_deadline"),
    resolutionDeadlineIso: optionalText(row, "resolution_deadline"),
    investigationNotes: optionalText(row, "investigation_notes"),
    recommendedResolution: optionalText(row, "recommended_resolution") as
      | DisputeRecord["recommendedResolution"]
      | undefined,
    finalResolution: optionalText(row, "final_resolution") as DisputeRecord["finalResolution"],
    resolutionReason: optionalText(row, "resolution_reason"),
    compensationId: optionalText(row, "compensation_id"),
    escalatedToSuperAdmin: booleanValue(row, "escalated_to_super_admin"),
    escalationReason: optionalText(row, "escalation_reason"),
    createdAt: dateText(row, "created_at"),
    resolvedAt: optionalText(row, "resolved_at"),
    resolvedBy: optionalText(row, "resolved_by"),
  };
}

async function getPrivateListingRow(client: SupabaseClient, listingId: string) {
  const { data, error } = await client
    .from("private_listings")
    .select("*")
    .eq("listing_id", listingId)
    .maybeSingle();
  checkError(error);
  return data ? record(data) : null;
}

export function createSupabaseRepositories(): RepositoryBundle {
  const client = requireSupabaseClient();

  const audit: AuditRepository = {
    async append(entry) {
      const logId = makeId("AUD");
      const createdAt = entry.createdAt ?? new Date().toISOString();
      const { data, error } = await client
        .from("audit_logs")
        .insert({
          log_id: logId,
          actor_uid: entry.actorUid,
          actor_role: entry.actorRole,
          action: entry.action,
          target_type: entry.targetType,
          target_id: entry.targetId,
          reason: entry.reason,
          before_summary: entry.beforeSummary ?? null,
          after_summary: entry.afterSummary ?? null,
          created_at: createdAt,
        })
        .select("*")
        .single();
      checkError(error);
      return mapAudit(record(data));
    },
    async listAll() {
      const { data, error } = await client.from("audit_logs").select("*").order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapAudit(record(item)));
    },
  };

  const listings: ListingsRepository = {
    async getApprovedPublicListings() {
      const { data, error } = await client
        .from("public_listings")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapPublicListing(record(item)));
    },
    async getPublicListingById(listingId) {
      const { data, error } = await client
        .from("public_listings")
        .select("*")
        .eq("listing_id", listingId)
        .eq("status", "approved")
        .maybeSingle();
      checkError(error);
      return data ? mapPublicListing(record(data)) : null;
    },
    async getPrivateListingById(listingId) {
      const row = await getPrivateListingRow(client, listingId);
      if (!row) return null;
      const { data, error } = await client
        .from("listing_owner_secrets")
        .select("*")
        .eq("listing_id", listingId)
        .maybeSingle();
      checkError(error);
      return mapPrivateListing(row, data ? record(data) : null);
    },
    async savePrivateListing(listing) {
      integerKobo(listing.rateKobo, "rateKobo");
      integerKobo(listing.cautionFeeKobo, "cautionFeeKobo");
      const { error } = await client.from("private_listings").upsert({
        listing_id: listing.listingId,
        partner_uid: listing.originatorUid,
        originator_display_name: listing.originatorDisplayName,
        designated_agent_uid: listing.designatedAgentUid ?? null,
        category: listing.category,
        status: listing.status,
        title: listing.title,
        summary: listing.summary,
        city: listing.city,
        area: listing.area,
        safe_street_label: listing.safeStreetLabel ?? null,
        rate_kobo: listing.rateKobo,
        caution_fee_kobo: listing.cautionFeeKobo,
        currency: "NGN",
        rental_basis: listing.rentalBasis,
        specs: listing.specs ?? {},
        rules: listing.rules ?? {},
        feature_ids: listing.featureIds,
        watermarked_photos: listing.watermarkedPhotos,
        private_original_media_refs: listing.privateOriginalMediaRefs,
        watermarked_video_url: listing.watermarkedVideoUrl ?? null,
        vehicle_or_vessel_identifier: listing.vehicleOrVesselIdentifier ?? null,
        authority_evidence_note: listing.authorityEvidenceNote ?? null,
        ownership_claim_status: listing.ownershipClaimStatus ?? null,
        original_introducer_uid: null,
        duplicate_flag_refs: listing.duplicateFlagIds,
        verified_property_badge: listing.verifiedPropertyBadge,
        average_rating: listing.averageRating ?? null,
        review_count: listing.reviewCount ?? 0,
        created_at: listing.createdAt,
        updated_at: listing.updatedAt,
      }, { onConflict: "listing_id" });
      checkError(error);

      const { error: secretsError } = await client.from("listing_owner_secrets").upsert({
        listing_id: listing.listingId,
        exact_building_number: listing.exactBuildingNumber ?? null,
        legal_owner_name: listing.legalOwnerPrivateContact?.name ?? null,
        legal_owner_phone: listing.legalOwnerPrivateContact?.phone ?? null,
        legal_owner_email: listing.legalOwnerPrivateContact?.email ?? null,
        property_manager_phone: listing.propertyManagerPhone ?? null,
        authority_evidence_ref: listing.authorityEvidenceNote ?? null,
        updated_at: listing.updatedAt,
      }, { onConflict: "listing_id" });
      checkError(secretsError);
    },
    async publishApprovedListing(listing) {
      if (listing.status !== "approved") {
        throw new Error("Only approved listings can be published to publicListings.");
      }
      integerKobo(listing.rateKobo, "rateKobo");
      integerKobo(listing.cautionFeeKobo, "cautionFeeKobo");
      const { error } = await client.from("public_listings").upsert({
        listing_id: listing.listingId,
        category: listing.category,
        status: "approved",
        title: listing.title,
        summary: listing.summary,
        city: listing.city,
        area: listing.area,
        safe_street_label: listing.safeStreetLabel ?? null,
        rate_kobo: listing.rateKobo,
        rental_basis: listing.rentalBasis,
        caution_fee_kobo: listing.cautionFeeKobo,
        currency: listing.currency,
        originator_partner_uid: listing.originatorPartnerId,
        originator_display_name: listing.originatorDisplayName,
        verified_property_badge: listing.verifiedPropertyBadge,
        specs: listing.specs ?? {},
        rules: listing.rules ?? {},
        feature_ids: listing.featureIds,
        watermarked_photos: listing.watermarkedPhotos,
        watermarked_video_url: listing.watermarkedVideoUrl ?? null,
        average_rating: listing.averageRating ?? null,
        review_count: listing.reviewCount ?? 0,
        created_at: listing.createdAt,
        updated_at: listing.updatedAt,
      }, { onConflict: "listing_id" });
      checkError(error);
    },
  };

  const bookings: BookingsRepository = {
    async acquireSlotsAtomic(req: HoldRequest): Promise<HoldResult> {
      const nowIso = req.nowIso ?? new Date().toISOString();
      const range = dbRange(req.category, req.startIso, req.endIso);
      const keys = expandDeterministicSlotIds(req.listingId, req.category, req.startIso, req.endIso);
      const expiresAtIso =
        req.holdType === "hold"
          ? new Date(new Date(nowIso).getTime() + (req.holdMinutes ?? 30) * 60_000).toISOString()
          : undefined;
      const { data, error } = await client.rpc("shortlet_acquire_booking_slots", {
        p_listing_id: req.listingId,
        p_booking_ref: req.bookingRef,
        p_hold_type: req.holdType,
        p_range_start: range.start,
        p_range_end: range.end,
        p_expires_at: expiresAtIso ?? null,
        p_now: nowIso,
        p_conflicting_key: keys[0] ?? req.bookingRef,
      });
      checkError(error);
      const result = record(data);
      if (result.ok === true) return { ok: true, acquiredKeys: keys, expiresAtIso };
      return {
        ok: false,
        conflictingKey: typeof result.conflictingKey === "string" ? result.conflictingKey : keys[0] ?? req.bookingRef,
        reason: typeof result.reason === "string" ? result.reason : "Inventory range is already held or confirmed.",
      };
    },
    async confirmAfterPaymentAtomic(params): Promise<PaymentConfirmationResult> {
      const range = dbRange(params.category, params.startIso, params.endIso);
      const nowIso = params.nowIso ?? new Date().toISOString();
      const { data, error } = await client.rpc("shortlet_confirm_booking_after_payment", {
        p_booking_ref: params.bookingRef,
        p_listing_id: params.listingId,
        p_range_start: range.start,
        p_range_end: range.end,
        p_payment_reference: params.paymentReference,
        p_now: nowIso,
        p_audit_log_id: makeId("AUD-LATE"),
      });
      checkError(error);
      const result = record(data);
      return {
        outcome: text(result, "outcome") as PaymentConfirmationResult["outcome"],
        auditLogId: optionalText(result, "auditLogId"),
        reason: text(result, "reason"),
      };
    },
    async cancelAndReleaseSlotsAtomic(params) {
      const range = dbRange(params.category, params.startIso, params.endIso);
      const keys = expandDeterministicSlotIds(params.listingId, params.category, params.startIso, params.endIso);
      const { data, error } = await client.rpc("shortlet_cancel_booking_and_release_slots", {
        p_booking_ref: params.bookingRef,
        p_listing_id: params.listingId,
        p_range_start: range.start,
        p_range_end: range.end,
        p_reason: params.reason,
        p_actor_uid: params.actorUid,
        p_actor_role: params.actorRole,
        p_now: params.nowIso ?? new Date().toISOString(),
        p_audit_log_id: makeId("AUD-CANCEL"),
      });
      checkError(error);
      const releasedCount = typeof data === "number" ? data : Number(data);
      if (!Number.isSafeInteger(releasedCount) || releasedCount < 0) {
        throw new Error("Supabase returned an invalid released reservation count.");
      }
      return { releasedKeys: releasedCount > 0 ? keys : [] };
    },
    async getBooking(bookingRef) {
      const { data, error } = await client.from("bookings").select("*").eq("booking_ref", bookingRef).maybeSingle();
      checkError(error);
      return data ? mapBooking(record(data)) : null;
    },
    async listBookingsByContact(normalizedContact) {
      const { data, error } = await client
        .from("bookings")
        .select("*")
        .eq("customer_contact", normalizedContact.trim().toLowerCase());
      checkError(error);
      return (data ?? []).map((item) => mapBooking(record(item)));
    },
    async listAll() {
      const { data, error } = await client.from("bookings").select("*").order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapBooking(record(item)));
    },
    async saveBooking(booking) {
      const { error } = await client.from("bookings").upsert(bookingToRow(booking), { onConflict: "booking_ref" });
      checkError(error);
    },
    async updateBookingStatus(bookingRef, nextStatus, patch) {
      const existing = await bookings.getBooking(bookingRef);
      if (!existing) return null;
      const updated = { ...existing, ...patch, status: nextStatus, updatedAt: new Date().toISOString() };
      await bookings.saveBooking(updated);
      return updated;
    },
  };

  const payments: PaymentsRepository = {
    async createOrBindPayment(payment) {
      integerKobo(payment.expectedAmountKobo, "expectedAmountKobo");
      if (payment.paidAmountKobo !== undefined) integerKobo(payment.paidAmountKobo, "paidAmountKobo");
      const { error } = await client.from("payments").upsert({
        payment_reference: payment.paymentReference,
        booking_ref: payment.bookingRef,
        expected_amount_kobo: payment.expectedAmountKobo,
        paid_amount_kobo: payment.paidAmountKobo ?? null,
        currency: payment.currency,
        status: payment.status,
        gateway_event_ids: payment.gatewayEventIds,
        verified_at: payment.verifiedAtIso ?? null,
        created_at: payment.createdAt,
      }, { onConflict: "payment_reference" });
      checkError(error);
    },
    async getPaymentByReference(reference) {
      const { data, error } = await client.from("payments").select("*").eq("payment_reference", reference).maybeSingle();
      checkError(error);
      return data ? mapPayment(record(data)) : null;
    },
    async getPaymentByBookingRef(bookingRef) {
      const { data, error } = await client.from("payments").select("*").eq("booking_ref", bookingRef).maybeSingle();
      checkError(error);
      return data ? mapPayment(record(data)) : null;
    },
    async updatePayment(reference, patch) {
      const existing = await payments.getPaymentByReference(reference);
      if (!existing) return null;
      const updated = { ...existing, ...patch };
      await payments.createOrBindPayment(updated);
      return updated;
    },
    async listAllPayments() {
      const { data, error } = await client.from("payments").select("*").order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapPayment(record(item)));
    },
  };

  const ledger: LedgerRepository = {
    async appendEntry(input: AppendLedgerInput) {
      integerKobo(input.amountKobo, "amountKobo", input.category === "reversal_adjustment");
      if (input.category !== "reversal_adjustment" && input.amountKobo < 0) {
        throw new Error("Non-reversal ledger entries must have non-negative integer amountKobo.");
      }
      if (input.currency !== "NGN") throw new Error("Only NGN ledger currency is supported in V1.");
      if (input.category === "reversal_adjustment" && !input.reversesEntryId) {
        throw new Error("A reversal ledger entry must reference the entry it reverses.");
      }
      const entry: ImmutableLedgerRecord = {
        ...input,
        entryId: input.entryId ?? makeId("LED"),
        createdAt: input.createdAt ?? new Date().toISOString(),
      };
      const { data, error } = await client.from("ledger_entries").insert({
        entry_id: entry.entryId,
        booking_ref: entry.bookingRef,
        partner_uid: entry.partnerUid ?? null,
        category: entry.category,
        amount_kobo: entry.amountKobo,
        currency: entry.currency,
        settlement_status: entry.settlementStatus,
        coordinating_admin_uid: entry.coordinatingAdminUid ?? null,
        paystack_reference: entry.paystackReference ?? null,
        reverses_entry_id: entry.reversesEntryId ?? null,
        notes: entry.notes ?? null,
        created_at: entry.createdAt,
      }).select("*").single();
      checkError(error);
      return mapLedger(record(data));
    },
    async appendReversal({ reversesEntryId, reason, actorUid, nowIso }) {
      const { data, error } = await client.from("ledger_entries").select("*").eq("entry_id", reversesEntryId).maybeSingle();
      checkError(error);
      if (!data) throw new Error(`Cannot reverse unknown ledger entry: ${reversesEntryId}`);
      if (!reason.trim()) throw new Error("A reversal reason is required for append-only ledger corrections.");
      const original = mapLedger(record(data));
      const reversal = await ledger.appendEntry({
        bookingRef: original.bookingRef,
        partnerUid: original.partnerUid,
        category: "reversal_adjustment",
        amountKobo: -original.amountKobo,
        currency: "NGN",
        settlementStatus: "disputed",
        coordinatingAdminUid: original.coordinatingAdminUid,
        paystackReference: original.paystackReference,
        reversesEntryId: original.entryId,
        notes: `Reversal of ${original.entryId} (${original.category}) by ${actorUid}: ${reason}`,
        createdAt: nowIso,
      });
      await audit.append({
        actorUid,
        actorRole: "super_admin",
        action: "LEDGER_REVERSAL_APPENDED",
        targetType: "ledger",
        targetId: reversal.entryId,
        reason,
        beforeSummary: `originalEntry=${original.entryId}, amountKobo=${original.amountKobo}`,
        afterSummary: `reversalEntry=${reversal.entryId}, amountKobo=${reversal.amountKobo}`,
        createdAt: nowIso,
      });
      return reversal;
    },
    async listByBookingRef(bookingRef) {
      const { data, error } = await client.from("ledger_entries").select("*").eq("booking_ref", bookingRef).order("created_at");
      checkError(error);
      return (data ?? []).map((item) => mapLedger(record(item)));
    },
    async listAll() {
      const { data, error } = await client.from("ledger_entries").select("*").order("created_at");
      checkError(error);
      return (data ?? []).map((item) => mapLedger(record(item)));
    },
  };

  const users: UsersRepository = {
    async getUser(uid) {
      const { data, error } = await client.from("users").select("*").eq("uid", uid).maybeSingle();
      checkError(error);
      return data ? mapUser(record(data)) : null;
    },
    async getUserByEmail(email) {
      const { data, error } = await client.from("users").select("*").eq("email", email.trim().toLowerCase()).maybeSingle();
      checkError(error);
      return data ? mapUser(record(data)) : null;
    },
    async saveUser(user) {
      const { error } = await client.from("users").upsert({
        uid: user.uid,
        role: user.role,
        status: user.status,
        display_name: user.displayName,
        email: user.email.trim().toLowerCase(),
        phone: user.phone ?? null,
        mfa_enforced: user.mfaEnforced,
        totp_secret_enc: encryptMfaSecret(user.totpSecretBase32),
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      }, { onConflict: "uid" });
      checkError(error);
    },
    async setStatus(uid, status) {
      const { data, error } = await client
        .from("users")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("uid", uid)
        .select("*")
        .maybeSingle();
      checkError(error);
      return data ? mapUser(record(data)) : null;
    },
  };

  const partners: PartnersRepository = {
    async getPartner(ownerUid) {
      const { data, error } = await client.from("partner_profiles").select("*").eq("partner_uid", ownerUid).maybeSingle();
      checkError(error);
      return data ? mapPartner(record(data)) : null;
    },
    async savePartner(profile) {
      const checked = validatePartnerBankDetails(profile.bankDetails);
      if (!checked.ok) throw new Error(`Compulsory partner bank details invalid: ${checked.error}`);
      const bank = checked.sanitized;
      const { error } = await client.from("partner_profiles").upsert({
        partner_uid: profile.ownerUid,
        display_name: profile.displayAttribution,
        business_type: profile.partnerType,
        email: profile.email,
        phone: profile.phone,
        verification_status: profile.verificationStatus,
        legal_name: profile.legalName,
        agency_name: profile.agencyName ?? null,
        display_attribution: profile.displayAttribution,
        id_type: profile.idType,
        private_id_doc_ref: profile.privateIdDocRef,
        channel_verified: profile.channelVerified,
        bank_code: bank.bankCode,
        bank_name: bank.bankName,
        account_number: bank.accountNumber,
        account_name: bank.accountName,
        paystack_recipient_code: bank.paystackRecipientCode ?? profile.paystackRecipientCode ?? null,
        notes: profile.reviewNotes ?? null,
        created_at: profile.createdAt,
        updated_at: profile.updatedAt,
      }, { onConflict: "partner_uid" });
      checkError(error);
    },
    async listAll() {
      const { data, error } = await client.from("partner_profiles").select("*").order("created_at");
      checkError(error);
      return (data ?? []).map((item) => mapPartner(record(item)));
    },
  };

  const tickets: TicketsRepository = {
    async getTicket(ticketRef) {
      const { data, error } = await client.from("enquiry_tickets").select("*").eq("ticket_ref", ticketRef).maybeSingle();
      checkError(error);
      return data ? mapTicket(record(data)) : null;
    },
    async saveTicket(ticket) {
      if (!ticket.assignedAdminUid) throw new Error("Enquiry tickets require an assigned admin UID.");
      const { error } = await client.from("enquiry_tickets").upsert({
        ticket_ref: ticket.ticketRef,
        listing_id: ticket.listingId ?? null,
        listing_title: ticket.listingTitle ?? null,
        customer_contact: ticket.customerContact,
        customer_name: ticket.customerName,
        assigned_admin_uid: ticket.assignedAdminUid,
        assigned_admin_name: ticket.assignedAdminName ?? null,
        status: ticket.status,
        last_message_text: ticket.lastMessageText,
        internal_notes: ticket.internalNotes,
        messages: ticket.messages,
        provider_message_ids: ticket.providerMessageIds,
        created_at: ticket.createdAt,
        updated_at: ticket.updatedAt,
      }, { onConflict: "ticket_ref" });
      checkError(error);
    },
    async listAll() {
      const { data, error } = await client.from("enquiry_tickets").select("*").order("updated_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapTicket(record(item)));
    },
  };

  const supportIssues: SupportIssuesRepository = {
    async getIssue(issueId) {
      const { data, error } = await client.from("support_issues").select("*").eq("issue_id", issueId).maybeSingle();
      checkError(error);
      return data ? mapSupportIssue(record(data)) : null;
    },
    async saveIssue(issue) {
      const { error } = await client.from("support_issues").upsert({
        issue_id: issue.issueId,
        booking_ref: issue.bookingRef,
        listing_id: issue.listingId,
        reported_by_uid: issue.reportedByUid ?? null,
        reported_by_role: issue.reportedByRole ?? null,
        assigned_admin_uid: issue.assignedAdminUid ?? null,
        severity: issue.severity,
        escalated_to_super_admin: issue.severity === "escalated_super_admin",
        status: issue.status,
        summary: issue.summary,
        resolution_notes: issue.resolutionNotes ?? null,
        created_at: issue.createdAt,
        updated_at: issue.updatedAt,
      }, { onConflict: "issue_id" });
      checkError(error);
    },
    async listByBookingRef(bookingRef) {
      const { data, error } = await client.from("support_issues").select("*").eq("booking_ref", bookingRef).order("created_at");
      checkError(error);
      return (data ?? []).map((item) => mapSupportIssue(record(item)));
    },
    async listAll() {
      const { data, error } = await client.from("support_issues").select("*").order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapSupportIssue(record(item)));
    },
  };

  const identityDocs: IdentityDocsRepository = {
    async saveMetadata(doc) {
      const { error } = await client.from("identity_documents").upsert({
        doc_id: doc.docId,
        partner_uid: doc.partnerUid,
        id_type: doc.idType,
        mime_type: doc.mimeType,
        byte_size: doc.byteSize,
        encrypted_storage_key: doc.encryptedStorageKey,
        iv_hex: doc.ivHex,
        auth_tag_hex: doc.authTagHex,
        retain_until: doc.retainUntilIso,
        deleted_at: doc.deletedAtIso ?? null,
        uploaded_at: doc.uploadedAt,
      }, { onConflict: "doc_id" });
      checkError(error);
    },
    async getMetadata(docId) {
      const { data, error } = await client.from("identity_documents").select("*").eq("doc_id", docId).maybeSingle();
      checkError(error);
      return data ? mapIdentityDoc(record(data)) : null;
    },
    async listExpired(nowIso) {
      const { data, error } = await client
        .from("identity_documents")
        .select("*")
        .is("deleted_at", null)
        .lte("retain_until", nowIso);
      checkError(error);
      return (data ?? []).map((item) => mapIdentityDoc(record(item)));
    },
    async markDeleted(docId, deletedAtIso) {
      const { error } = await client.from("identity_documents").update({ deleted_at: deletedAtIso }).eq("doc_id", docId);
      checkError(error);
    },
  };

  const config: ConfigRepository = {
    async getConfig() {
      const { data, error } = await client.from("system_config").select("*").eq("config_key", "default").maybeSingle();
      checkError(error);
      if (data) return mapConfig(record(data));
      return { ...DEFAULT_CONFIG };
    },
    async updateConfig(patch) {
      const current = await config.getConfig();
      const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
      const { data, error } = await client.from("system_config").upsert({
        config_key: "default",
        operational_admin_cap: updated.operationalAdminCap,
        service_charge_unit_kobo: integerKobo(updated.serviceChargeUnitKobo, "serviceChargeUnitKobo"),
        admin_split_kobo: integerKobo(updated.adminSplitKobo, "adminSplitKobo"),
        founder_split_kobo: integerKobo(updated.founderSplitKobo, "founderSplitKobo"),
        ads_ops_split_kobo: integerKobo(updated.adsOpsSplitKobo, "adsOpsSplitKobo"),
        car_partial_day_cutoff_hours: updated.carPartialDayCutoffHours,
        round_robin_enabled: updated.roundRobinEnabled,
        video_watermark_enabled: updated.videoWatermarkEnabled,
        identity_doc_retention_days: updated.identityDocRetentionDays,
        official_whatsapp_number: updated.officialWhatsAppNumber,
        updated_at: updated.updatedAt,
      }, { onConflict: "config_key" }).select("*").single();
      checkError(error);
      return mapConfig(record(data));
    },
  };

  const violations: ViolationsRepository = {
    async getViolation(violationId) {
      const { data, error } = await client
        .from("partner_violations")
        .select("*")
        .eq("violation_id", violationId)
        .maybeSingle();
      checkError(error);
      return data ? mapViolation(record(data)) : null;
    },
    async saveViolation(violation) {
      const { error } = await client.from("partner_violations").upsert({
        violation_id: violation.violationId,
        partner_uid: violation.partnerUid,
        partner_display_name: violation.partnerDisplayName,
        violation_type: violation.violationType,
        severity: violation.severity,
        booking_ref: violation.bookingRef ?? null,
        listing_id: violation.listingId ?? null,
        description: violation.description,
        evidence: violation.evidence,
        reported_by: violation.reportedBy,
        reported_by_role: violation.reportedByRole,
        status: violation.status,
        investigation_notes: violation.investigationNotes ?? null,
        investigated_by: violation.investigatedBy ?? null,
        consequence_applied: violation.consequenceApplied,
        consequence_reason: violation.consequenceReason ?? null,
        suspension_start: violation.suspensionStartIso ?? null,
        suspension_end: violation.suspensionEndIso ?? null,
        appeal_submitted_at: violation.appealSubmittedAt ?? null,
        appeal_reason: violation.appealReason ?? null,
        appeal_decision: violation.appealDecision ?? null,
        appeal_resolved_at: violation.appealResolvedAt ?? null,
        appeal_resolved_by: violation.appealResolvedBy ?? null,
        created_at: violation.createdAt,
        resolved_at: violation.resolvedAt ?? null,
        resolved_by: violation.resolvedBy ?? null,
      }, { onConflict: "violation_id" });
      checkError(error);
    },
    async listByPartner(partnerUid) {
      const { data, error } = await client
        .from("partner_violations")
        .select("*")
        .eq("partner_uid", partnerUid)
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapViolation(record(item)));
    },
    async listAll() {
      const { data, error } = await client
        .from("partner_violations")
        .select("*")
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapViolation(record(item)));
    },
  };

  const compensations: CompensationsRepository = {
    async getCompensation(compensationId) {
      const { data, error } = await client
        .from("compensation_records")
        .select("*")
        .eq("compensation_id", compensationId)
        .maybeSingle();
      checkError(error);
      return data ? mapCompensation(record(data)) : null;
    },
    async saveCompensation(compensation) {
      integerKobo(compensation.guestRefundKobo, "guestRefundKobo");
      integerKobo(compensation.guestInconvenienceKobo, "guestInconvenienceKobo");
      integerKobo(compensation.agentCompensationKobo, "agentCompensationKobo");
      integerKobo(compensation.agentInconvenienceKobo, "agentInconvenienceKobo");
      integerKobo(compensation.totalCompensationKobo, "totalCompensationKobo");
      const expectedTotal =
        compensation.guestRefundKobo +
        compensation.guestInconvenienceKobo +
        compensation.agentCompensationKobo +
        compensation.agentInconvenienceKobo;
      if (!Number.isSafeInteger(expectedTotal) || expectedTotal <= 0 || expectedTotal !== compensation.totalCompensationKobo) {
        throw new Error("Compensation total must equal the positive sum of guest and agent amounts in kobo.");
      }
      const { error } = await client.from("compensation_records").upsert({
        compensation_id: compensation.compensationId,
        booking_ref: compensation.bookingRef,
        reason: compensation.reason,
        affected_party: compensation.affectedParty,
        guest_uid: compensation.guestUid ?? null,
        agent_uid: compensation.agentUid ?? null,
        owner_uid: compensation.ownerUid ?? null,
        guest_refund_kobo: compensation.guestRefundKobo,
        guest_inconvenience_kobo: compensation.guestInconvenienceKobo,
        agent_compensation_kobo: compensation.agentCompensationKobo,
        agent_inconvenience_kobo: compensation.agentInconvenienceKobo,
        total_compensation_kobo: compensation.totalCompensationKobo,
        currency: compensation.currency,
        status: compensation.status,
        proposed_by: compensation.proposedBy,
        proposed_at: compensation.proposedAt,
        approved_by: compensation.approvedBy ?? null,
        approved_at: compensation.approvedAt ?? null,
        executed_at: compensation.executedAt ?? null,
        paystack_transfer_ref: compensation.paystackTransferRef ?? null,
        rejection_reason: compensation.rejectionReason ?? null,
        created_at: compensation.createdAt,
      }, { onConflict: "compensation_id" });
      checkError(error);
    },
    async listByBookingRef(bookingRef) {
      const { data, error } = await client
        .from("compensation_records")
        .select("*")
        .eq("booking_ref", bookingRef)
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapCompensation(record(item)));
    },
    async listAll() {
      const { data, error } = await client
        .from("compensation_records")
        .select("*")
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapCompensation(record(item)));
    },
  };

  const disputes: DisputesRepository = {
    async getDispute(disputeId) {
      const { data, error } = await client
        .from("disputes")
        .select("*")
        .eq("dispute_id", disputeId)
        .maybeSingle();
      checkError(error);
      return data ? mapDispute(record(data)) : null;
    },
    async saveDispute(dispute) {
      const { error } = await client.from("disputes").upsert({
        dispute_id: dispute.disputeId,
        booking_ref: dispute.bookingRef,
        listing_id: dispute.listingId,
        dispute_type: dispute.disputeType,
        initiated_by: dispute.initiatedBy,
        initiated_by_role: dispute.initiatedByRole,
        respondent_uid: dispute.respondentUid,
        respondent_role: dispute.respondentRole,
        summary: dispute.summary,
        status: dispute.status,
        priority: dispute.priority,
        assigned_investigator_uid: dispute.assignedInvestigatorUid ?? null,
        evidence: dispute.evidence,
        evidence_deadline: dispute.evidenceDeadlineIso ?? null,
        resolution_deadline: dispute.resolutionDeadlineIso ?? null,
        investigation_notes: dispute.investigationNotes ?? null,
        recommended_resolution: dispute.recommendedResolution ?? null,
        final_resolution: dispute.finalResolution ?? null,
        resolution_reason: dispute.resolutionReason ?? null,
        compensation_id: dispute.compensationId ?? null,
        escalated_to_super_admin: dispute.escalatedToSuperAdmin,
        escalation_reason: dispute.escalationReason ?? null,
        created_at: dispute.createdAt,
        resolved_at: dispute.resolvedAt ?? null,
        resolved_by: dispute.resolvedBy ?? null,
      }, { onConflict: "dispute_id" });
      checkError(error);
    },
    async listByBookingRef(bookingRef) {
      const { data, error } = await client
        .from("disputes")
        .select("*")
        .eq("booking_ref", bookingRef)
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapDispute(record(item)));
    },
    async listAll() {
      const { data, error } = await client
        .from("disputes")
        .select("*")
        .order("created_at", { ascending: false });
      checkError(error);
      return (data ?? []).map((item) => mapDispute(record(item)));
    },
  };

  return {
    listings,
    bookings,
    payments,
    ledger,
    tickets,
    users,
    partners,
    supportIssues,
    audit,
    identityDocs,
    config,
    violations,
    compensations,
    disputes,
  };
}
