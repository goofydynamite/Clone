import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// POST — client submits a testimonial (after feedback)
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { project_id, quote } = await request.json();
    if (!project_id || !quote) return NextResponse.json({ error: "project_id and quote required" }, { status: 400 });

    const admin = createAdminClient();

    // Get client info
    const { data: profile } = await admin.from("profiles").select("full_name, company").eq("id", user.id).single();

    // Get feedback rating
    const { data: feedback } = await admin.from("project_feedback").select("rating").eq("project_id", project_id).eq("client_id", user.id).single();

    const { data, error } = await admin.from("testimonials").insert({
      client_id: user.id,
      project_id,
      quote,
      rating: feedback?.rating || null,
      client_name: profile?.full_name || null,
      client_company: profile?.company || null,
      approved: false,
    }).select().single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ testimonial: data });
  } catch (err) {
    console.error("Testimonial submit error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// GET — admin lists all testimonials
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { data } = await admin.from("testimonials").select("*").order("created_at", { ascending: false });
    return NextResponse.json({ testimonials: data || [] });
  } catch (err) {
    console.error("Testimonials fetch error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// PUT — admin approves/features a testimonial
export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id, approved, featured } = await request.json();
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const updateData: Record<string, unknown> = {};
    if (typeof approved === "boolean") updateData.approved = approved;
    if (typeof featured === "boolean") updateData.featured = featured;

    const { error } = await admin.from("testimonials").update(updateData).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Testimonial update error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
