import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { notifyStatusChanged } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const adminSupabase = createAdminClient();
    const { data: profile } = await adminSupabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { title, client_id, status, description, notes } = await request.json();
    if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });

    const { data: project, error } = await adminSupabase
      .from("projects")
      .insert({
        title,
        client_id: client_id || null,
        status: status || "kickoff",
        description: description || null,
        notes: notes || null,
        owner_id: user.id,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Log activity
    await adminSupabase.from("activity_log").insert({
      user_id: user.id,
      action: "project_created",
      entity_type: "project",
      entity_id: project.id,
      metadata: { title, client_id, status },
    });

    // Notify client about the new project
    if (client_id) {
      notifyStatusChanged(client_id, title, status || "kickoff").catch(() => {});
    }

    return NextResponse.json({ project });
  } catch (err) {
    console.error("Project creation error:", err);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
