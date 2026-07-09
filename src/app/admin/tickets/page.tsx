import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import SLAMetrics from "./SLAMetrics";
import TicketsBoard from "./TicketsBoard";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage() {
  const ownerId = await requireAdminOwnerId();
  const admin = createAdminClient();

  const [ticketsRes, projectsRes, clientsRes, repliesRes] = await Promise.all([
    admin.from("tickets")
      .select("*, projects:project_id(title)")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false }),
    admin.from("projects").select("id, title").eq("owner_id", ownerId).order("title"),
    admin.from("profiles").select("id, full_name").eq("role", "client").eq("owner_id", ownerId).order("full_name"),
    admin.from("ticket_replies")
      .select("id, ticket_id, created_at, profiles:sender_id(role)")
      .order("created_at", { ascending: true }),
  ]);

  // Enrich tickets with client names
  const clientMap = new Map((clientsRes.data || []).map((c) => [c.id, c.full_name]));
  const tickets = (ticketsRes.data || []).map((t) => ({
    ...t,
    client_name: clientMap.get(t.client_id) || "Unknown",
  }));
  const openCount = tickets.filter((t) => t.status === "open").length;

  // Calculate SLA metrics
  const replies = repliesRes.data || [];

  // Average first response time: first admin reply - ticket created
  const firstResponseTimes: number[] = [];
  for (const ticket of tickets) {
    const firstAdminReply = replies.find((r) => {
      const profile = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      return r.ticket_id === ticket.id && profile?.role === "admin";
    });
    if (firstAdminReply) {
      const diffMs = new Date(firstAdminReply.created_at).getTime() - new Date(ticket.created_at).getTime();
      firstResponseTimes.push(diffMs);
    }
  }
  const avgFirstResponseMs = firstResponseTimes.length > 0
    ? firstResponseTimes.reduce((a, b) => a + b, 0) / firstResponseTimes.length
    : 0;

  // Average resolution time: resolved_at - created_at (for resolved/closed tickets)
  const resolutionTimes: number[] = [];
  for (const ticket of tickets) {
    if ((ticket.status === "resolved" || ticket.status === "closed") && ticket.resolved_at) {
      const diffMs = new Date(ticket.resolved_at).getTime() - new Date(ticket.created_at).getTime();
      resolutionTimes.push(diffMs);
    }
  }
  const avgResolutionMs = resolutionTimes.length > 0
    ? resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length
    : 0;

  return (
    <>
      <PageHeading title="Support Tickets" subtitle={`${openCount} open · ${tickets.length} total`} />
      <SLAMetrics avgFirstResponseMs={avgFirstResponseMs} avgResolutionMs={avgResolutionMs} />
      <TicketsBoard tickets={tickets} projects={projectsRes.data || []} clients={clientsRes.data || []} />
    </>
  );
}
