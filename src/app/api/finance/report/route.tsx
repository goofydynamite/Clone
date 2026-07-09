import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// TODO: wire up PDF generation.
//
// The backup implementation rendered a full financial report PDF with
// @react-pdf/renderer (summary stats, monthly breakdown table, top clients
// table — see the backup's src/app/api/finance/report/route.tsx for the
// complete layout/styles to reintroduce later). Per the same explicit scope
// limits applied to the invoice PDF route (see
// src/app/api/invoices/[id]/pdf/route.tsx), the @react-pdf/renderer
// dependency was NOT added to this repo, so PDF rendering is stubbed out
// below. Auth checks are preserved so this route is safe to call — it just
// returns a placeholder response instead of a PDF.

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // TODO: wire up PDF generation — return the rendered financial report PDF here.
    return NextResponse.json(
      { error: "PDF export is not yet available." },
      { status: 501 }
    );
  } catch (err) {
    console.error("Finance report error:", err);
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
