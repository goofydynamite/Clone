import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: contract } = await admin.from("contracts").select("*").eq("id", id).single();
    if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Admin or the contract's own client can view
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin" && contract.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ contract });
  } catch (err) {
    console.error("Contract fetch error:", err);
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { data: contract } = await admin.from("contracts").select("status").eq("id", id).single();
    if (!contract) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (contract.status === "signed") {
      return NextResponse.json({ error: "Signed contracts cannot be deleted" }, { status: 400 });
    }

    await admin.from("contracts").delete().eq("id", id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contract delete error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
