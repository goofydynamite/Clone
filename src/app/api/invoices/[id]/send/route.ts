import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendInvoiceEmail } from "@/lib/email";

type RouteContext = { params: Promise<{ id: string }> };

// Send invoice email to client
export async function POST(_request: Request, context: RouteContext) {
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

    // Fetch invoice with client info
    const { data: invoice } = await supabase
      .from("invoices")
      .select("*, profiles:client_id(full_name)")
      .eq("id", id)
      .single();

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Prevent re-sending if already paid or cancelled
    if (invoice.status === "paid" || invoice.status === "cancelled") {
      return NextResponse.json(
        { error: `Cannot send an invoice with status "${invoice.status}"` },
        { status: 400 }
      );
    }

    // Get client email from auth.users
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const adminSupabase = createAdminClient();
    const { data: { user: clientUser } } = await adminSupabase.auth.admin.getUserById(invoice.client_id);
    const clientEmail = clientUser?.email;
    const clientName = invoice.profiles?.full_name || "Client";

    if (!clientEmail) {
      return NextResponse.json({ error: "Client has no email address" }, { status: 400 });
    }

    // Update status to sent
    await supabase
      .from("invoices")
      .update({ status: "sent", updated_at: new Date().toISOString() })
      .eq("id", id);

    // Send email
    const invoiceUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in"}/portal/billing/${id}`;
    await sendInvoiceEmail(
      clientEmail,
      clientName,
      invoice.invoice_number,
      Number(invoice.total),
      invoice.currency || "INR",
      invoice.due_date
        ? new Date(invoice.due_date).toLocaleDateString("en-IN", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })
        : "No due date",
      invoiceUrl
    );

    // Log activity
    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "invoice_sent",
      entity_type: "invoice",
      entity_id: id,
      metadata: {
        invoice_number: invoice.invoice_number,
        sent_to: clientEmail,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Invoice send error:", err);
    return NextResponse.json({ error: "Failed to send invoice" }, { status: 500 });
  }
}
