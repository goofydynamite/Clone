import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

// Permanently delete a client and all related data
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;

    // Auth check
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Verify client exists
    const { data: client } = await admin.from("profiles").select("id, full_name").eq("id", id).eq("role", "client").single();
    if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

    // Get client's project IDs for cascade
    const { data: projects } = await admin.from("projects").select("id").eq("client_id", id);
    const projectIds = (projects || []).map((p) => p.id);

    // Cascade delete in order
    if (projectIds.length > 0) {
      await admin.from("messages").delete().in("project_id", projectIds);
      await admin.from("deliverables").delete().in("project_id", projectIds);
      await admin.from("project_briefs").delete().in("project_id", projectIds);
      await admin.from("documents").delete().in("project_id", projectIds);
    }
    await admin.from("change_requests").delete().eq("client_id", id);
    await admin.from("projects").delete().eq("client_id", id);
    await admin.from("payments").delete().eq("client_id", id);
    await admin.from("invoices").delete().eq("client_id", id);
    await admin.from("contracts").delete().eq("client_id", id);
    await admin.from("documents").delete().eq("client_id", id);
    await admin.from("credentials").delete().eq("client_id", id);
    await admin.from("recurring_invoices").delete().eq("client_id", id);
    await admin.from("activity_log").delete().eq("user_id", id);
    await admin.from("notification_preferences").delete().eq("user_id", id);
    await admin.from("project_feedback").delete().eq("client_id", id);
    await admin.from("profiles").delete().eq("id", id);

    // Delete auth user
    try {
      await admin.auth.admin.deleteUser(id);
    } catch (authErr) {
      console.error("Failed to delete auth user:", authErr);
    }

    // Log the deletion
    await admin.from("activity_log").insert({
      user_id: user.id,
      action: "client_deleted",
      entity_type: "profile",
      metadata: { client_name: client.full_name, client_id: id },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Client delete error:", err);
    return NextResponse.json({ error: "Failed to delete client" }, { status: 500 });
  }
}
