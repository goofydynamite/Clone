import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { notifyStatusChanged } from "@/lib/notifications";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { status } = await request.json();
    if (!status) return NextResponse.json({ error: "Status required" }, { status: 400 });

    // Get current project to check if status actually changed
    const { data: project } = await supabase.from("projects").select("*").eq("id", id).single();
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const oldStatus = project.status;

    // Update project
    const { error } = await supabase
      .from("projects")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Log activity
    await supabase.from("activity_log").insert({
      user_id: user.id,
      action: "project_status_changed",
      entity_type: "project",
      entity_id: id,
      metadata: { old_status: oldStatus, new_status: status, title: project.title },
    });

    // Notify client if status changed and project has a client
    if (oldStatus !== status && project.client_id) {
      notifyStatusChanged(project.client_id, project.title, status).catch(() => {});
    }

    // Telegram alert on launch
    if (status === "launched") {
      const { sendTelegramAlert } = await import("@/lib/telegram");
      const clientName = project.client_id
        ? (await supabase.from("profiles").select("full_name").eq("id", project.client_id).single()).data?.full_name || "Unknown"
        : "No client";
      sendTelegramAlert({ type: "project_launched", project: project.title, client: clientName }).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Project status update error:", err);
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }
}
