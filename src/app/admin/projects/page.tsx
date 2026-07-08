import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ProjectSearch from "./ProjectSearch";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const ownerId = await requireAdminOwnerId();
  const supabase = createAdminClient();

  const { data: projects } = await supabase
    .from("projects")
    .select("*, profiles:client_id(full_name)")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeading
        title="Projects"
        subtitle={`${projects?.length || 0} total`}
        actions={
          <Link href="/admin/projects/new" className="btn-accent">+ New Project</Link>
        }
      />
      <ProjectSearch projects={projects || []} />
    </>
  );
}
