import { createAdminClient } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import AvatarCircle from "@/components/admin-dashboard/AvatarCircle";
import ClientDetailTabs from "./ClientDetailTabs";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ClientDetailPage({ params }: Props) {
  const { id } = await params;
  const admin = createAdminClient();

  const [clientRes, projectsRes, invoicesRes, contractsRes, docsRes, credsRes, activityRes] = await Promise.all([
    admin.from("profiles").select("*").eq("id", id).single(),
    admin.from("projects").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    admin.from("invoices").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    admin.from("contracts").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    admin.from("documents").select("*, projects:project_id(title)").eq("client_id", id).order("created_at", { ascending: false }),
    admin.from("credentials").select("*, projects:project_id(title)").eq("client_id", id).order("updated_at", { ascending: false }),
    admin.from("activity_log").select("*").or(`user_id.eq.${id},metadata->>client_id.eq.${id}`).order("created_at", { ascending: false }).limit(15),
  ]);

  if (!clientRes.data) notFound();
  const client = clientRes.data;
  const projects = projectsRes.data || [];
  const invoices = invoicesRes.data || [];
  const contracts = contractsRes.data || [];
  const documents = docsRes.data || [];
  const credentials = credsRes.data || [];
  const activity = activityRes.data || [];

  const totalBilled = invoices.reduce((s, i) => s + Number(i.total), 0);
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.total), 0);
  const outstanding = totalBilled - totalPaid;

  // Counts for nuclear delete
  const counts = {
    projects: projects.length,
    invoices: invoices.length,
    contracts: contracts.length,
    documents: documents.length,
    credentials: credentials.length,
  };

  return (
    <>
      <PageHeading
        title=""
        actions={
          <Link href="/admin/clients" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Clients
          </Link>
        }
      />

      {/* Client header */}
      <div className="flex items-center gap-4 mb-8">
        <AvatarCircle name={client.full_name || "?"} size="lg" />
        <div>
          <h2 className="text-2xl font-bold text-[var(--fg)]">{client.full_name || "Unnamed Client"}</h2>
          <p className="text-[var(--muted)] text-sm">
            {client.company || ""}
            {client.company && " · "}
            Joined {new Date(client.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
          </p>
        </div>
      </div>

      <ClientDetailTabs
        client={client}
        projects={projects}
        invoices={invoices}
        contracts={contracts}
        documents={documents}
        credentials={credentials}
        activity={activity}
        totalBilled={totalBilled}
        totalPaid={totalPaid}
        outstanding={outstanding}
        counts={counts}
      />
    </>
  );
}
