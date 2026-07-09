import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// TODO: wire up PDF generation.
//
// The backup implementation rendered a full contract PDF with @react-pdf/renderer
// (cover page, parsed section renderer, payment/milestone/revision stat cards,
// signature block -- see the backup's
// src/app/api/contracts/[id]/pdf/route.tsx for the complete layout/styles to
// reintroduce later). Per explicit scope limits for this port (mirroring the
// same decision already made for src/app/api/invoices/[id]/pdf/route.tsx),
// the @react-pdf/renderer dependency was NOT added to this repo, so PDF
// rendering is stubbed out below. Auth/ownership checks are preserved so
// this route is safe to call -- it just returns a placeholder response
// instead of a PDF.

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

    const { data: contract } = await adminSupabase
      .from("contracts")
      .select("*")
      .eq("id", id)
      .single();

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    // Check access: admin can see all, client can only see their own
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin" && contract.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // TODO: wire up PDF generation -- return the rendered contract PDF here.
    return NextResponse.json(
      {
        error: "PDF export is not yet available.",
        title: contract.title,
      },
      { status: 501 }
    );
  } catch (err) {
    console.error("Contract PDF generation error:", err);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
