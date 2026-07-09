import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// GET — list tickets (admin sees all tickets they own, client sees own)
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();

    let query = admin.from("tickets")
      .select("*, projects:project_id(title)")
      .order("created_at", { ascending: false });

    if (profile?.role !== "admin") {
      query = query.eq("client_id", user.id);
    } else {
      query = query.eq("owner_id", user.id);
    }

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ tickets: data });
  } catch (err) {
    console.error("Tickets fetch error:", err);
    return NextResponse.json({ error: "Failed to fetch tickets" }, { status: 500 });
  }
}

// POST — create ticket (client or admin)
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { subject, description, category, priority, project_id } = body;

    if (!subject || !description || !category) {
      return NextResponse.json({ error: "Subject, description, and category are required" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role, owner_id").eq("id", user.id).single();

    // Determine owner_id: if admin creates ticket, owner is themselves. If client, owner is their admin.
    const ticketOwnerId = profile?.role === "admin" ? user.id : profile?.owner_id;

    const { data, error } = await admin
      .from("tickets")
      .insert({
        client_id: profile?.role === "admin" ? (body.client_id || user.id) : user.id,
        project_id: project_id || null,
        subject,
        description,
        category,
        priority: priority || "normal",
        status: "open",
        owner_id: ticketOwnerId || null,
      })
      .select("*, projects:project_id(title)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from("activity_log").insert({
      user_id: user.id, action: "ticket_created", entity_type: "ticket", entity_id: data.id,
      metadata: { subject, category, priority: priority || "normal" },
    });

    // NOTE: the backup sent an email to the admin here via @/lib/email +
    // @/lib/email-automations (isAutomationEnabled("ticket_created")). Neither
    // sendTicketCreatedEmail nor the email-automations toggle table exist in
    // this project yet (this repo's @/lib/email.ts only ports sendInvoiceEmail
    // so far — see its header comment), so that email send is intentionally
    // skipped here, matching the same omission already made in
    // src/app/api/clients/create/route.ts for the welcome email.

    // Telegram alert
    const { sendTelegramAlert } = await import("@/lib/telegram");
    const { data: clientProfile } = await admin.from("profiles").select("full_name").eq("id", data.client_id).single();
    sendTelegramAlert({
      type: "ticket_created",
      subject,
      category,
      priority: priority || "normal",
      client: clientProfile?.full_name || undefined,
    }).catch(() => {});

    return NextResponse.json({ ticket: data });
  } catch (err) {
    console.error("Ticket create error:", err);
    return NextResponse.json({ error: "Failed to create ticket" }, { status: 500 });
  }
}

// PUT — update ticket (status, admin notes)
export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { id, status, admin_notes } = body;
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    const admin = createAdminClient();

    // Only admin can update tickets
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status) updateData.status = status;
    if (admin_notes !== undefined) updateData.admin_notes = admin_notes;
    if (status === "resolved" || status === "closed") updateData.resolved_at = new Date().toISOString();

    const { data, error } = await admin.from("tickets").update(updateData).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from("activity_log").insert({
      user_id: user.id, action: "ticket_updated", entity_type: "ticket", entity_id: id,
      metadata: { status, subject: data.subject },
    });

    // NOTE: the backup emailed the client about the status change here
    // (sendTicketStatusEmail, gated by isAutomationEnabled("ticket_status")).
    // Skipped for the same reason as the create-email above — see that
    // comment and src/lib/email.ts's header note.

    return NextResponse.json({ ticket: data });
  } catch (err) {
    console.error("Ticket update error:", err);
    return NextResponse.json({ error: "Failed to update ticket" }, { status: 500 });
  }
}
