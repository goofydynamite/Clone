import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";

// GET — list replies for a ticket
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(request.url);
    const ticketId = url.searchParams.get("ticket_id");
    if (!ticketId) return NextResponse.json({ error: "ticket_id required" }, { status: 400 });

    const admin = createAdminClient();

    // Verify user is admin or the ticket's client
    const { data: ticket } = await admin.from("tickets").select("client_id").eq("id", ticketId).single();
    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin" && ticket.client_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data, error } = await admin
      .from("ticket_replies")
      .select("*, profiles:sender_id(full_name, role)")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ replies: data });
  } catch (err) {
    console.error("Ticket replies fetch error:", err);
    return NextResponse.json({ error: "Failed to fetch replies" }, { status: 500 });
  }
}

// POST — add reply
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { ticket_id, body } = await request.json();
    if (!ticket_id || !body) return NextResponse.json({ error: "ticket_id and body required" }, { status: 400 });

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("ticket_replies")
      .insert({ ticket_id, sender_id: user.id, body })
      .select("*, profiles:sender_id(full_name, role)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Update ticket updated_at
    await admin.from("tickets").update({ updated_at: new Date().toISOString() }).eq("id", ticket_id);

    // NOTE: the backup emailed the other party here (sendTicketReplyEmail via
    // @/lib/email + @/lib/email-automations, isAutomationEnabled("ticket_reply")).
    // That email helper and the automations-toggle table don't exist in this
    // project yet, so the send is intentionally skipped — see the same
    // omission (and rationale) in src/app/api/tickets/route.ts and
    // src/app/api/clients/create/route.ts.

    return NextResponse.json({ reply: data });
  } catch (err) {
    console.error("Ticket reply error:", err);
    return NextResponse.json({ error: "Failed to add reply" }, { status: 500 });
  }
}
