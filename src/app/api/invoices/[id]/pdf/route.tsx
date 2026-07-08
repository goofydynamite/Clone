import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// TODO: wire up PDF generation.
//
// The backup implementation rendered a full invoice PDF with @react-pdf/renderer
// (logo, line items, totals, paid banner, etc — see the backup's
// src/app/api/invoices/[id]/pdf/route.tsx for the complete layout/styles to
// reintroduce later). Per explicit scope limits for this port, the
// @react-pdf/renderer dependency was NOT added to this repo, so PDF rendering
// is stubbed out below. Auth/ownership checks are preserved so this route is
// safe to call — it just returns a placeholder response instead of a PDF.

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminSupabase = createAdminClient();

    const { data: invoice } = await adminSupabase
      .from("invoices")
      .select("*, profiles:client_id(full_name, company)")
      .eq("id", id)
      .single();

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Check access: admin can see all, client can only see their own
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && invoice.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // TODO: wire up PDF generation — return the rendered invoice PDF here.
    return NextResponse.json(
      {
        error: "PDF export is not yet available.",
        invoice_number: invoice.invoice_number,
      },
      { status: 501 }
    );
  } catch (err) {
    console.error("PDF generation error:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
