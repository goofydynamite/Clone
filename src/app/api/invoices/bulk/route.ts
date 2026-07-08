import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { ids, status } = await request.json();
    if (!ids || !Array.isArray(ids) || ids.length === 0 || !status) {
      return NextResponse.json({ error: "IDs array and status are required" }, { status: 400 });
    }

    const { error } = await supabase
      .from("invoices")
      .update({ status, updated_at: new Date().toISOString() })
      .in("id", ids);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: `bulk_invoice_${status}`,
      entity_type: "invoice",
      metadata: { count: ids.length, status },
    });

    return NextResponse.json({ success: true, updated: ids.length });
  } catch (err) {
    console.error("Bulk invoice update error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
