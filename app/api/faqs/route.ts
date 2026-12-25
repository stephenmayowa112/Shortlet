import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { FAQ } from "@/lib/types";

// GET /api/faqs - Get all active FAQs (public)
export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      );
    }

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("faqs")
      .select("*")
      .eq("active", true)
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("[API /faqs GET] Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to fetch FAQs" },
        { status: 500 }
      );
    }

    // Transform to camelCase
    const faqs: FAQ[] = (data || []).map((row: any) => ({
      faqId: row.faq_id,
      category: row.category,
      question: row.question,
      answer: row.answer,
      sortOrder: row.sort_order,
      active: row.active,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return NextResponse.json({ faqs }, { status: 200 });
  } catch (err) {
    console.error("[API /faqs GET] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
