import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { 
          error: "Supabase not configured",
          missing: {
            url: !supabaseUrl,
            serviceKey: !supabaseServiceKey
          }
        },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Test 1: Check public listings
    const { data: listings, error: listingsError } = await supabase
      .from("public_listings")
      .select("listing_id, title, category")
      .limit(10);

    if (listingsError) {
      return NextResponse.json(
        { error: "Failed to fetch listings", details: listingsError.message },
        { status: 500 }
      );
    }

    // Test 2: Check feature catalogue
    const { data: features, error: featuresError } = await supabase
      .from("feature_catalogue")
      .select("feature_id, label")
      .limit(5);

    if (featuresError) {
      return NextResponse.json(
        { error: "Failed to fetch features", details: featuresError.message },
        { status: 500 }
      );
    }

    // Test 3: Check system config
    const { data: config, error: configError } = await supabase
      .from("system_config")
      .select("*")
      .eq("config_key", "default")
      .single();

    if (configError) {
      return NextResponse.json(
        { error: "Failed to fetch config", details: configError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Supabase connection successful!",
      data: {
        listingsCount: listings?.length || 0,
        listings: listings?.map(l => ({ id: l.listing_id, title: l.title, category: l.category })),
        featuresCount: features?.length || 0,
        features: features?.map(f => ({ id: f.feature_id, label: f.label })),
        config: config ? {
          adminCap: config.operational_admin_cap,
          whatsapp: config.official_whatsapp_number
        } : null
      }
    });

  } catch (error) {
    return NextResponse.json(
      { 
        error: "Unexpected error",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
