import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

// GET — list installments for an invoice
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();

    // Verify access
    const { data: invoice } = await admin.from("invoices").select("client_id").eq("id", id).single();
    if (!invoice) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin" && invoice.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: installments } = await admin
      .from("invoice_installments")
      .select("*")
      .eq("invoice_id", id)
      .order("installment_number");

    return NextResponse.json({ installments: installments || [] });
  } catch (err) {
    console.error("Installments GET error:", err);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

// POST — create payment plan
export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const { data: invoice } = await admin.from("invoices").select("total, has_installments").eq("id", id).single();
    if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    if (invoice.has_installments) return NextResponse.json({ error: "Plan already exists" }, { status: 400 });

    const { installments } = await request.json();
    if (!installments || !Array.isArray(installments) || installments.length < 2) {
      return NextResponse.json({ error: "At least 2 installments required" }, { status: 400 });
    }

    // Validate amounts sum to total
    const sum = installments.reduce((s: number, i: { amount: number }) => s + Number(i.amount), 0);
    const total = Number(invoice.total);
    if (Math.abs(sum - total) > 0.01) {
      return NextResponse.json({ error: `Installments sum (₹${sum}) doesn't match invoice total (₹${total})` }, { status: 400 });
    }

    // Create installments
    const rows = installments.map((inst: { amount: number; due_date: string }, i: number) => ({
      invoice_id: id,
      installment_number: i + 1,
      amount: inst.amount,
      due_date: inst.due_date,
      status: "pending",
    }));

    const { error: insertError } = await admin.from("invoice_installments").insert(rows);
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

    // Mark invoice
    await admin.from("invoices").update({ has_installments: true }).eq("id", id);

    // Log
    await admin.from("activity_log").insert({
      user_id: user.id,
      action: "payment_plan_created",
      entity_type: "invoice",
      entity_id: id,
      metadata: { installment_count: installments.length },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Installments POST error:", err);
    return NextResponse.json({ error: "Failed to create plan" }, { status: 500 });
  }
}

// PUT — mark installment as paid or remove plan
export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const body = await request.json();

    // Remove plan
    if (body.action === "remove_plan") {
      await admin.from("invoice_installments").delete().eq("invoice_id", id);
      await admin.from("invoices").update({ has_installments: false }).eq("id", id);
      return NextResponse.json({ success: true });
    }

    // Mark installment as paid
    if (body.action === "mark_paid" && body.installment_id) {
      await admin.from("invoice_installments").update({
        status: "paid",
        paid_at: new Date().toISOString(),
      }).eq("id", body.installment_id);

      // Check if all installments are paid
      const { data: remaining } = await admin
        .from("invoice_installments")
        .select("id")
        .eq("invoice_id", id)
        .neq("status", "paid");

      if (!remaining || remaining.length === 0) {
        // All paid — mark parent invoice as paid
        await admin.from("invoices").update({
          status: "paid",
          paid_at: new Date().toISOString(),
        }).eq("id", id);
      }

      return NextResponse.json({ success: true, all_paid: !remaining || remaining.length === 0 });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("Installments PUT error:", err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
