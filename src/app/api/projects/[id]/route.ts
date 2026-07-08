import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Cascade delete
    await admin.from("messages").delete().eq("project_id", id);
    await admin.from("deliverables").delete().eq("project_id", id);
    await admin.from("change_requests").delete().eq("project_id", id);
    await admin.from("project_briefs").delete().eq("project_id", id);
    await admin.from("documents").delete().eq("project_id", id);
    await admin.from("project_feedback").delete().eq("project_id", id);
    await admin.from("projects").delete().eq("id", id);

    await admin.from("activity_log").insert({
      user_id: user.id, action: "project_deleted", entity_type: "project", entity_id: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Project delete error:", err);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
