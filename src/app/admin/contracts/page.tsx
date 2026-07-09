import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ContractManager from "./ContractManager";

export const dynamic = "force-dynamic";

export default async function AdminContractsPage() {
  const ownerId = await requireAdminOwnerId();
  const admin = createAdminClient();

  const [contractsRes, clientsRes, projectsRes] = await Promise.all([
    admin
      .from("contracts")
      .select("*, profiles:client_id(full_name, company)")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false }),
    admin
      .from("profiles")
      .select("id, full_name")
      .eq("role", "client")
      .eq("owner_id", ownerId)
      .order("full_name"),
    admin
      .from("projects")
      .select("id, title, client_id")
      .eq("owner_id", ownerId)
      .order("title"),
  ]);

  return (
    <>
      <PageHeading title="Contracts" subtitle={`${contractsRes.data?.length || 0} total`} />
      <ContractManager
        contracts={contractsRes.data || []}
        clients={clientsRes.data || []}
        projects={projectsRes.data || []}
      />
    </>
  );
}
