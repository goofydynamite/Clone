import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendInvoiceEmail } from "@/lib/email";

// Generate next invoice number
async function getNextInvoiceNumber(supabase: Awaited<ReturnType<typeof createClient>>) {
  const year = new Date().getFullYear();
  const { data } = await supabase
    .from("invoices")
    .select("invoice_number")
    .like("invoice_number", `ELIF-${year}-%`)
    .order("created_at", { ascending: false })
    .limit(1);

  if (!data || data.length === 0) {
    return `ELIF-${year}-001`;
  }

  const lastNum = data[0].invoice_number;
  const parts = lastNum.split("-");
  const seq = parseInt(parts[2], 10);
  if (isNaN(seq)) {
    return `ELIF-${year}-001`;
  }
  return `ELIF-${year}-${String(seq + 1).padStart(3, "0")}`;
}

// CREATE invoice
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify admin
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
      client_id,
      project_id,
      line_items,
      tax_percent,
      discount,
      due_date,
      notes,
      status, // 'draft', 'sent', or 'paid'
    } = body;

    if (!client_id || !line_items || !Array.isArray(line_items) || line_items.length === 0) {
      return NextResponse.json({ error: "Client and line items are required" }, { status: 400 });
    }

    // Calculate totals
    const subtotal = line_items.reduce(
      (sum: number, item: { quantity: number; rate: number }) =>
        sum + item.quantity * item.rate,
      0
    );
    const taxPct = tax_percent ?? 18;
    const taxAmount = Math.round(subtotal * (taxPct / 100) * 100) / 100;
    const disc = discount ?? 0;
    const total = Math.max(0, subtotal + taxAmount - disc);

    const invoiceNumber = await getNextInvoiceNumber(supabase);

    const { data: invoice, error } = await supabase
      .from("invoices")
      .insert({
        client_id,
        project_id: project_id || null,
        invoice_number: invoiceNumber,
        line_items: line_items.map((item: { description: string; quantity: number; rate: number }) => ({
          description: item.description,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.quantity * item.rate,
        })),
        subtotal,
        tax_percent: taxPct,
        tax_amount: taxAmount,
        discount: disc,
        total,
        due_date: due_date || null,
        notes: notes || null,
        status: status || "draft",
        owner_id: user.id,
        ...(status === "paid" ? { paid_at: new Date().toISOString() } : {}),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log activity
    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "invoice_created",
      entity_type: "invoice",
      entity_id: invoice.id,
      metadata: { invoice_number: invoiceNumber, total, client_id },
    });

    // If status is 'sent', send email
    if (status === "sent") {
      const { data: client } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", client_id)
        .single();

      // Get email from auth.users
      const { createAdminClient } = await import("@/lib/supabase/admin");
      const adminSupabase = createAdminClient();
      const { data: { user: clientUser } } = await adminSupabase.auth.admin.getUserById(client_id);
      const clientEmail = clientUser?.email;

      if (clientEmail) {
        const invoiceUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in"}/portal/billing/${invoice.id}`;
        try {
          await sendInvoiceEmail(
            clientEmail,
            client?.full_name || "Client",
            invoiceNumber,
            total,
            "INR",
            due_date || "No due date",
            invoiceUrl
          );
        } catch (emailErr) {
          console.error("Failed to send invoice email:", emailErr);
        }
      }
    }

    return NextResponse.json({ invoice });
  } catch (err) {
    console.error("Invoice creation error:", err);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
