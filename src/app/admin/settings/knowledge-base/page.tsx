import { createAdminClient } from "@/lib/supabase/admin";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import KBManager from "./KBManager";

export const dynamic = "force-dynamic";

export default async function KnowledgeBasePage() {
  const admin = createAdminClient();
  const { data } = await admin.from("kb_articles").select("*").order("sort_order").order("created_at");

  return (
    <>
      <PageHeading title="Knowledge Base" subtitle="Help articles for clients" />
      <KBManager articles={data || []} />
    </>
  );
}
