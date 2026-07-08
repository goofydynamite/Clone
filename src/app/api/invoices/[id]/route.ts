import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

// UPDATE invoice
export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const {
      line_items,
      tax_percent,
      discount,
      due_date,
      notes,
      status,
      project_id,
    } = body;

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (line_items && Array.isArray(line_items)) {
      const subtotal = line_items.reduce(
        (sum: number, item: { quantity: number; rate: number }) =>
          sum + item.quantity * item.rate,
        0
      );
      const taxPct = tax_percent ?? 18;
      const taxAmount = Math.round(subtotal * (taxPct / 100) * 100) / 100;
      const disc = discount ?? 0;
      const total = Math.max(0, subtotal + taxAmount - disc);

      updateData.line_items = line_items.map((item: { description: string; quantity: number; rate: number }) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        amount: item.quantity * item.rate,
      }));
      updateData.subtotal = subtotal;
      updateData.tax_percent = taxPct;
      updateData.tax_amount = taxAmount;
      updateData.discount = disc;
      updateData.total = total;
    }

    if (due_date !== undefined) updateData.due_date = due_date || null;
    if (notes !== undefined) updateData.notes = notes || null;
    if (status) updateData.status = status;
    if (project_id !== undefined) updateData.project_id = project_id || null;

    const { data: invoice, error } = await supabase
      .from("invoices")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log activity
    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "invoice_updated",
      entity_type: "invoice",
      entity_id: id,
      metadata: { status: invoice.status },
    });

    return NextResponse.json({ invoice });
  } catch (err) {
    console.error("Invoice update error:", err);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

// DELETE invoice
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { error } = await supabase.from("invoices").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "invoice_deleted",
      entity_type: "invoice",
      entity_id: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Invoice delete error:", err);
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
