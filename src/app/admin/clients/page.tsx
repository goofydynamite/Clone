import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ClientSearch from "./ClientSearch";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  const ownerId = await requireAdminOwnerId();
  const supabase = createAdminClient();

  const { data: clients } = await supabase
    .from("profiles")
    .select("id, full_name, company, phone, role, is_active, created_at")
    .eq("role", "client")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  const { data: projects } = await supabase.from("projects").select("client_id, status").eq("owner_id", ownerId);
  const { data: invoices } = await supabase.from("invoices").select("client_id, total, status").eq("owner_id", ownerId);

  const projectCounts: Record<string, number> = {};
  const activeProjectCounts: Record<string, number> = {};
  projects?.forEach((p) => {
    if (p.client_id) {
      projectCounts[p.client_id] = (projectCounts[p.client_id] || 0) + 1;
      if (p.status !== "launched") activeProjectCounts[p.client_id] = (activeProjectCounts[p.client_id] || 0) + 1;
    }
  });

  const outstandingByClient: Record<string, number> = {};
  const lifetimeByClient: Record<string, number> = {};
  invoices?.forEach((inv) => {
    if (inv.client_id) {
      if (inv.status === "sent" || inv.status === "overdue") {
        outstandingByClient[inv.client_id] = (outstandingByClient[inv.client_id] || 0) + Number(inv.total);
      }
      if (inv.status === "paid") {
        lifetimeByClient[inv.client_id] = (lifetimeByClient[inv.client_id] || 0) + Number(inv.total);
      }
    }
  });

  return (
    <>
      <PageHeading
        title="Clients"
        subtitle={`${clients?.length || 0} total`}
        actions={
          <Link href="/admin/clients/new" className="btn-accent">+ New Client</Link>
        }
      />
      <ClientSearch
        clients={(clients || []).map((c) => ({
          ...c,
          projectCount: projectCounts[c.id] || 0,
          activeProjects: activeProjectCounts[c.id] || 0,
          outstanding: outstandingByClient[c.id] || 0,
          lifetimeValue: lifetimeByClient[c.id] || 0,
        }))}
      />
    </>
  );
}
