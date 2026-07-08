import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendInvoiceEmail } from "@/lib/email";

/**
 * Generate invoices from recurring schedules that are due.
 * Call this from a cron job or manually from the admin UI.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const today = new Date().toISOString().split("T")[0];

    // Find all active recurring invoices due today or earlier
    const { data: due } = await supabase
      .from("recurring_invoices")
      .select("*, profiles:client_id(full_name)")
      .eq("is_active", true)
      .lte("next_due_date", today);

    if (!due || due.length === 0) {
      return NextResponse.json({ generated: 0, message: "No recurring invoices due" });
    }

    let generated = 0;

    for (const schedule of due) {
      // Generate invoice number
      const year = new Date().getFullYear();
      const { data: lastInv } = await supabase
        .from("invoices")
        .select("invoice_number")
        .like("invoice_number", `ELIF-${year}-%`)
        .order("created_at", { ascending: false })
        .limit(1);

      let seq = 1;
      if (lastInv && lastInv.length > 0) {
        const parts = lastInv[0].invoice_number.split("-");
        const parsed = parseInt(parts[2], 10);
        if (!isNaN(parsed)) seq = parsed + 1;
      }
      const invoiceNumber = `ELIF-${year}-${String(seq).padStart(3, "0")}`;

      // Calculate totals
      const lineItems = schedule.line_items || [];
      const subtotal = lineItems.reduce((s: number, i: { quantity: number; rate: number }) => s + i.quantity * i.rate, 0);
      const taxAmount = Math.round(subtotal * ((schedule.tax_percent || 18) / 100) * 100) / 100;
      const total = Math.max(0, subtotal + taxAmount - (schedule.discount || 0));

      // Create invoice
      const { data: invoice, error } = await supabase
        .from("invoices")
        .insert({
          client_id: schedule.client_id,
          project_id: schedule.project_id,
          invoice_number: invoiceNumber,
          line_items: lineItems,
          subtotal,
          tax_percent: schedule.tax_percent || 18,
          tax_amount: taxAmount,
          discount: schedule.discount || 0,
          total,
          currency: schedule.currency || "INR",
          due_date: schedule.next_due_date,
          notes: schedule.notes,
          status: "sent",
        })
        .select()
        .single();

      if (error) {
        console.error(`Failed to generate invoice for schedule ${schedule.id}:`, error);
        continue;
      }

      // Send email - get client email from auth.users
      const { createAdminClient } = await import("@/lib/supabase/admin");
      const adminSupabase = createAdminClient();
      const { data: { user: clientUser } } = await adminSupabase.auth.admin.getUserById(schedule.client_id);

      if (clientUser?.email) {
        const invoiceUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://elifstudio.in"}/portal/billing/${invoice.id}`;
        try {
          await sendInvoiceEmail(
            clientUser.email,
            schedule.profiles?.full_name || "Client",
            invoiceNumber,
            total,
            schedule.currency || "INR",
            schedule.next_due_date,
            invoiceUrl
          );
        } catch (emailErr) {
          console.error("Failed to send recurring invoice email:", emailErr);
        }
      }

      // Calculate next due date
      const nextDate = new Date(schedule.next_due_date);
      switch (schedule.frequency) {
        case "weekly": nextDate.setDate(nextDate.getDate() + 7); break;
        case "monthly": nextDate.setMonth(nextDate.getMonth() + 1); break;
        case "quarterly": nextDate.setMonth(nextDate.getMonth() + 3); break;
        case "yearly": nextDate.setFullYear(nextDate.getFullYear() + 1); break;
      }

      // Update schedule
      await supabase
        .from("recurring_invoices")
        .update({
          next_due_date: nextDate.toISOString().split("T")[0],
          last_generated: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", schedule.id);

      // Log activity
      await supabase.from("activity_log").insert({
        user_id: user.id,
        action: "recurring_invoice_generated",
        entity_type: "invoice",
        entity_id: invoice.id,
        metadata: { invoice_number: invoiceNumber, schedule_id: schedule.id },
      });

      generated++;
    }

    return NextResponse.json({ generated, message: `Generated ${generated} invoice(s)` });
  } catch (err) {
    console.error("Recurring invoice generation error:", err);
    return NextResponse.json({ error: "Failed to generate invoices" }, { status: 500 });
  }
}
