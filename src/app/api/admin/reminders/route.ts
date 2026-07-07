import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Reminder = {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  link: string;
  days_waiting: number;
  urgency: "low" | "medium" | "high";
};

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const now = Date.now();
    const ownerId = user.id;
    const reminders: Reminder[] = [];

    // 1. Deliverables pending review for 3+ days
    const threeDaysAgo = new Date(now - 3 * 86400000).toISOString();
    const { data: staleDeliverables } = await admin
      .from("deliverables")
      .select("id, title, project_id, updated_at")
      .eq("status", "review")
      .eq("owner_id", ownerId)
      .lte("updated_at", threeDaysAgo);

    for (const d of staleDeliverables || []) {
      const days = Math.floor((now - new Date(d.updated_at).getTime()) / 86400000);
      const { data: project } = await admin.from("projects").select("title, client_id").eq("id", d.project_id).single();
      const { data: clientProfile } = project?.client_id
        ? await admin.from("profiles").select("full_name").eq("id", project.client_id).single()
        : { data: null };
      reminders.push({
        id: `del-${d.id}`,
        type: "deliverable_review",
        title: `"${d.title}" pending review`,
        subtitle: `${clientProfile?.full_name || "Client"} · ${project?.title || "Project"} · ${days}d waiting`,
        link: `/admin/projects/${d.project_id}`,
        days_waiting: days,
        urgency: days >= 7 ? "high" : days >= 5 ? "medium" : "low",
      });
    }

    // 2. Invoices unpaid for 5+ days
    const fiveDaysAgo = new Date(now - 5 * 86400000).toISOString();
    const { data: unpaidInvoices } = await admin
      .from("invoices")
      .select("id, invoice_number, total, currency, client_id, created_at")
      .in("status", ["sent", "overdue"])
      .eq("owner_id", ownerId)
      .lte("created_at", fiveDaysAgo);

    for (const inv of unpaidInvoices || []) {
      const days = Math.floor((now - new Date(inv.created_at).getTime()) / 86400000);
      const { data: clientProfile } = await admin.from("profiles").select("full_name").eq("id", inv.client_id).single();
      reminders.push({
        id: `inv-${inv.id}`,
        type: "invoice_unpaid",
        title: `${inv.invoice_number} unpaid`,
        subtitle: `${clientProfile?.full_name || "Client"} · ${inv.currency || "INR"} ${Number(inv.total).toLocaleString("en-IN")} · ${days}d`,
        link: `/admin/invoices/${inv.id}`,
        days_waiting: days,
        urgency: days >= 14 ? "high" : days >= 7 ? "medium" : "low",
      });
    }

    // 3. Unanswered client messages (2+ days)
    const twoDaysAgo = new Date(now - 2 * 86400000).toISOString();
    const { data: recentMessages } = await admin
      .from("messages")
      .select("id, project_id, sender_id, created_at, profiles:sender_id(full_name, role)")
      .lte("created_at", twoDaysAgo)
      .order("created_at", { ascending: false })
      .limit(50);

    const projectLastMsg = new Map<string, NonNullable<typeof recentMessages>[number]>();
    for (const msg of recentMessages || []) {
      if (!projectLastMsg.has(msg.project_id)) {
        projectLastMsg.set(msg.project_id, msg);
      }
    }
    for (const [projectId, msg] of projectLastMsg) {
      const msgProfile = Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles;
      if (msgProfile?.role === "client") {
        const days = Math.floor((now - new Date(msg.created_at).getTime()) / 86400000);
        const { data: project } = await admin.from("projects").select("title").eq("id", projectId).single();
        reminders.push({
          id: `msg-${msg.id}`,
          type: "message_unanswered",
          title: `Unanswered message from ${msgProfile.full_name || "client"}`,
          subtitle: `${project?.title || "Project"} · ${days}d ago`,
          link: `/admin/projects/${projectId}`,
          days_waiting: days,
          urgency: days >= 5 ? "high" : days >= 3 ? "medium" : "low",
        });
      }
    }

    // 4. Unsigned contracts (3+ days)
    const { data: unsignedContracts } = await admin
      .from("contracts")
      .select("id, title, client_id, sent_at")
      .in("status", ["sent", "viewed"])
      .eq("owner_id", ownerId)
      .not("sent_at", "is", null)
      .lte("sent_at", new Date(now - 3 * 86400000).toISOString());

    for (const c of unsignedContracts || []) {
      const days = Math.floor((now - new Date(c.sent_at!).getTime()) / 86400000);
      const { data: clientProfile } = await admin.from("profiles").select("full_name").eq("id", c.client_id).single();
      reminders.push({
        id: `con-${c.id}`,
        type: "contract_unsigned",
        title: `"${c.title}" unsigned`,
        subtitle: `${clientProfile?.full_name || "Client"} · Sent ${days}d ago`,
        link: "/admin/contracts",
        days_waiting: days,
        urgency: days >= 7 ? "high" : "medium",
      });
    }

    // 5. Unresponded tickets (4+ hours)
    const fourHoursAgo = new Date(now - 4 * 3600000).toISOString();
    const { data: openTickets } = await admin
      .from("tickets")
      .select("id, subject, client_id, created_at")
      .eq("status", "open")
      .eq("owner_id", ownerId)
      .lte("created_at", fourHoursAgo);

    for (const t of openTickets || []) {
      const { data: replies } = await admin
        .from("ticket_replies")
        .select("id, profiles:sender_id(role)")
        .eq("ticket_id", t.id)
        .limit(1);

      const hasAdminReply = (replies || []).some((r) => {
        const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
        return p?.role === "admin";
      });

      if (!hasAdminReply) {
        const hours = Math.floor((now - new Date(t.created_at).getTime()) / 3600000);
        const { data: clientProfile } = await admin.from("profiles").select("full_name").eq("id", t.client_id).single();
        reminders.push({
          id: `tkt-${t.id}`,
          type: "ticket_unresponded",
          title: `"${t.subject}" needs response`,
          subtitle: `${clientProfile?.full_name || "Client"} · ${hours}h waiting`,
          link: "/admin/tickets",
          days_waiting: Math.ceil(hours / 24),
          urgency: hours >= 24 ? "high" : hours >= 8 ? "medium" : "low",
        });
      }
    }

    const urgencyOrder = { high: 0, medium: 1, low: 2 };
    reminders.sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency] || b.days_waiting - a.days_waiting);

    return NextResponse.json({ reminders });
  } catch (err) {
    console.error("Reminders API error:", err);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
