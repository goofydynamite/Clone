import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    const { client_id, project_id, line_items, tax_percent, discount, notes, frequency, next_due_date, auto_send } = body;

    if (!client_id || !line_items?.length || !frequency || !next_due_date) {
      return NextResponse.json({ error: "Client, line items, frequency, and next due date are required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("recurring_invoices")
      .insert({
        client_id,
        project_id: project_id || null,
        line_items,
        tax_percent: tax_percent ?? 18,
        discount: discount ?? 0,
        notes: notes || null,
        frequency,
        next_due_date,
        auto_send: auto_send ?? false,
        owner_id: user.id,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ recurringInvoice: data });
  } catch (err) {
    console.error("Recurring invoice create error:", err);
    return NextResponse.json({ error: "Failed to create" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    const { id, is_active, auto_send, frequency, next_due_date, line_items, tax_percent, discount, notes } = body;
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (is_active !== undefined) updates.is_active = is_active;
    if (auto_send !== undefined) updates.auto_send = auto_send;
    if (frequency !== undefined) updates.frequency = frequency;
    if (next_due_date !== undefined) updates.next_due_date = next_due_date;
    if (line_items !== undefined) updates.line_items = line_items;
    if (tax_percent !== undefined) updates.tax_percent = tax_percent;
    if (discount !== undefined) updates.discount = discount;
    if (notes !== undefined) updates.notes = notes;

    const { data, error } = await supabase
      .from("recurring_invoices")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ recurringInvoice: data });
  } catch (err) {
    console.error("Recurring invoice update error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await request.json();
    const { error } = await supabase.from("recurring_invoices").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Recurring invoice delete error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
