import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import DocumentManager from "./DocumentManager";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [docsRes, clientsRes, projectsRes] = await Promise.all([
    adminSupabase
      .from("documents")
      .select("*, profiles:client_id(full_name), projects:project_id(title)")
      .eq("owner_id", ownerId)
      .order("created_at", { ascending: false }),
    adminSupabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "client")
      .eq("owner_id", ownerId)
      .order("full_name"),
    adminSupabase.from("projects").select("id, title, client_id").eq("owner_id", ownerId).order("title"),
  ]);

  return (
    <>
      <PageHeading
        title="Documents"
        subtitle={`${docsRes.data?.length || 0} files`}
      />
      <DocumentManager
        documents={docsRes.data || []}
        clients={clientsRes.data || []}
        projects={projectsRes.data || []}
      />
    </>
  );
}
