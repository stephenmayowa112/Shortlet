import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { FAQ, FAQCategory } from "@/lib/types";

// Helper to verify super admin (simplified for now - enhance with actual auth)
function isSuperAdmin(request: NextRequest): boolean {
  // TODO: Implement actual session verification
  // For now, check a header or session cookie
  const authHeader = request.headers.get("x-admin-role");
  return authHeader === "super_admin";
}

// GET /api/admin/faqs - Get all FAQs (including inactive) for admin
export async function GET(request: NextRequest) {
  try {
    if (!isSuperAdmin(request)) {
      return NextResponse.json(
        { error: "Unauthorized - Super admin only" },
        { status: 403 }
      );
    }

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
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("[API /admin/faqs GET] Supabase error:", error);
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
    console.error("[API /admin/faqs GET] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/admin/faqs - Create new FAQ
export async function POST(request: NextRequest) {
  try {
    if (!isSuperAdmin(request)) {
      return NextResponse.json(
        { error: "Unauthorized - Super admin only" },
        { status: 403 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { category, question, answer, sortOrder, active } = body;

    // Validation
    if (!category || !["clients", "agents_hosts", "general"].includes(category)) {
      return NextResponse.json(
        { error: "Invalid category" },
        { status: 400 }
      );
    }

    if (!question || question.length < 5 || question.length > 500) {
      return NextResponse.json(
        { error: "Question must be 5-500 characters" },
        { status: 400 }
      );
    }

    if (!answer || answer.length < 5 || answer.length > 2000) {
      return NextResponse.json(
        { error: "Answer must be 5-2000 characters" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("faqs")
      .insert({
        category,
        question: question.trim(),
        answer: answer.trim(),
        sort_order: sortOrder || 0,
        active: active !== false,
      })
      .select()
      .single();

    if (error) {
      console.error("[API /admin/faqs POST] Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to create FAQ" },
        { status: 500 }
      );
    }

    // Transform to camelCase
    const faq: FAQ = {
      faqId: data.faq_id,
      category: data.category,
      question: data.question,
      answer: data.answer,
      sortOrder: data.sort_order,
      active: data.active,
      createdBy: data.created_by,
      updatedBy: data.updated_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    return NextResponse.json({ faq }, { status: 201 });
  } catch (err) {
    console.error("[API /admin/faqs POST] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/faqs - Update FAQ
export async function PUT(request: NextRequest) {
  try {
    if (!isSuperAdmin(request)) {
      return NextResponse.json(
        { error: "Unauthorized - Super admin only" },
        { status: 403 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { faqId, category, question, answer, sortOrder, active } = body;

    if (!faqId) {
      return NextResponse.json(
        { error: "FAQ ID required" },
        { status: 400 }
      );
    }

    const updates: any = {};
    if (category) updates.category = category;
    if (question) updates.question = question.trim();
    if (answer) updates.answer = answer.trim();
    if (typeof sortOrder === "number") updates.sort_order = sortOrder;
    if (typeof active === "boolean") updates.active = active;

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("faqs")
      .update(updates)
      .eq("faq_id", faqId)
      .select()
      .single();

    if (error) {
      console.error("[API /admin/faqs PUT] Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to update FAQ" },
        { status: 500 }
      );
    }

    // Transform to camelCase
    const faq: FAQ = {
      faqId: data.faq_id,
      category: data.category,
      question: data.question,
      answer: data.answer,
      sortOrder: data.sort_order,
      active: data.active,
      createdBy: data.created_by,
      updatedBy: data.updated_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    return NextResponse.json({ faq }, { status: 200 });
  } catch (err) {
    console.error("[API /admin/faqs PUT] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/faqs - Delete FAQ
export async function DELETE(request: NextRequest) {
  try {
    if (!isSuperAdmin(request)) {
      return NextResponse.json(
        { error: "Unauthorized - Super admin only" },
        { status: 403 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const faqId = searchParams.get("faqId");

    if (!faqId) {
      return NextResponse.json(
        { error: "FAQ ID required" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseClient();

    const { error } = await supabase
      .from("faqs")
      .delete()
      .eq("faq_id", faqId);

    if (error) {
      console.error("[API /admin/faqs DELETE] Supabase error:", error);
      return NextResponse.json(
        { error: "Failed to delete FAQ" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[API /admin/faqs DELETE] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
