"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  PublicListing,
  PrivateListingRecord,
  PartnerProfile,
  BookingRecord,
  FeatureCatalogueItem,
  StaffAccount,
  SystemConfig,
} from "@/lib/types";

let supabaseInstance: SupabaseClient | null = null;

// Re-export createClient for convenience
export { createClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function getSupabaseClient(): SupabaseClient {
  if (supabaseInstance) return supabaseInstance;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase credentials not configured");
  }

  supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });

  return supabaseInstance;
}

/**
 * Fetch all public listings (approved only)
 */
export async function fetchPublicListings(): Promise<PublicListing[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("public_listings")
    .select("*")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Error fetching public listings:", error);
    return [];
  }

  return (data || []).map((row) => ({
    listingId: row.listing_id,
    category: row.category,
    status: row.status,
    title: row.title,
    summary: row.summary,
    city: row.city,
    area: row.area,
    safeStreetLabel: row.safe_street_label,
    rateKobo: row.rate_kobo,
    rentalBasis: row.rental_basis,
    cautionFeeKobo: row.caution_fee_kobo,
    currency: row.currency,
    originatorDisplayName: row.originator_display_name,
    verifiedPropertyBadge: row.verified_property_badge,
    specs: row.specs,
    rules: row.rules,
    featureIds: row.feature_ids,
    watermarkedPhotos: row.watermarked_photos,
    watermarkedVideoUrl: row.watermarked_video_url,
    originatorPartnerUid: row.originator_partner_uid,
    originatorPartnerId: row.originator_partner_uid, // Same as originatorPartnerUid
    averageRating: row.average_rating,
    reviewCount: row.review_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

/**
 * Subscribe to real-time updates for public listings
 */
export function subscribeToPublicListings(
  callback: (listings: PublicListing[]) => void
): any | null {
  if (!isSupabaseConfigured()) return null;

  const supabase = getSupabaseClient();
  
  const channel = supabase
    .channel("public_listings_changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "public_listings",
      },
      async () => {
        const listings = await fetchPublicListings();
        callback(listings);
      }
    )
    .subscribe();

  return channel;
}

/**
 * Fetch feature catalogue
 */
export async function fetchFeatureCatalogue(): Promise<FeatureCatalogueItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("feature_catalogue")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.warn("Error fetching feature catalogue:", error);
    return [];
  }

  return (data || []).map((row) => ({
    featureId: row.feature_id,
    label: row.label,
    group: row.feature_group,
    active: row.active,
    synonyms: row.synonyms || [],
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  }));
}

/**
 * Fetch system config
 */
export async function fetchSystemConfig(): Promise<SystemConfig | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("system_config")
    .select("*")
    .eq("config_key", "default")
    .single();

  if (error) {
    console.warn("Error fetching system config:", error);
    return null;
  }

  if (!data) return null;

  return {
    operationalAdminCap: data.operational_admin_cap,
    serviceChargeUnitKobo: data.service_charge_unit_kobo,
    adminSplitKobo: data.admin_split_kobo,
    founderSplitKobo: data.founder_split_kobo,
    adsOpsSplitKobo: data.ads_ops_split_kobo,
    carPartialDayCutoffHours: data.car_partial_day_cutoff_hours,
    roundRobinEnabled: data.round_robin_enabled,
    videoWatermarkEnabled: data.video_watermark_enabled,
    identityDocRetentionDays: data.identity_doc_retention_days,
    officialWhatsAppNumber: data.official_whatsapp_number,
    updatedAt: data.updated_at,
  };
}

/**
 * Test Supabase connection
 */
export async function testSupabaseConnection(): Promise<{ connected: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { connected: false, error: "Supabase credentials not configured" };
  }
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("system_config").select("config_key").limit(1);
    
    if (error) {
      return { connected: false, error: error.message };
    }
    
    return { connected: true };
  } catch (error) {
    return { 
      connected: false, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
}
