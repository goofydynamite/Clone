import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import TicketThread from "./TicketThread";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export default async function AdminTicketDetailPage({ params }: Props) {
  const { id } = await params;
  const ownerId = await requireAdminOwnerId();
  const admin = createAdminClient();

  const [ticketRes, repliesRes] = await Promise.all([
    admin.from("tickets")
      .select("*, projects:project_id(title), profiles:client_id(full_name)")
      .eq("id", id)
      .eq("owner_id", ownerId)
      .single(),
    admin.from("ticket_replies")
      .select("*, profiles:sender_id(full_name, role)")
      .eq("ticket_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (!ticketRes.data) notFound();

  const ticket = ticketRes.data;
  const project = Array.isArray(ticket.projects) ? ticket.projects[0] : ticket.projects;
  const clientProfile = Array.isArray(ticket.profiles) ? ticket.profiles[0] : ticket.profiles;

  return (
    <>
      <PageHeading
        title={ticket.subject}
        actions={
          <Link href="/admin/tickets" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Tickets
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-4 mb-8">
        <StatusBadge status={ticket.status} />
        <span className="ui-label text-[var(--muted)]">{ticket.priority} priority</span>
        {ticket.category && <span className="ui-label text-[var(--muted)]">{String(ticket.category).replace(/_/g, " ")}</span>}
        <span className="ui-label text-[var(--accent)]">{clientProfile?.full_name || "Unknown client"}</span>
        {project?.title && <span className="ui-label text-[var(--muted)]">{project.title}</span>}
        <span className="ui-label text-[var(--muted)]">
          Opened {new Date(ticket.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>

      <TicketThread ticket={ticket} replies={repliesRes.data || []} />
    </>
  );
}
