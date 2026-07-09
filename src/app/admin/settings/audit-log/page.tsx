import { createAdminClient } from "@/lib/supabase/admin";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import AuditLogTable from "./AuditLogTable";

export const dynamic = "force-dynamic";

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string; entity?: string; from?: string; to?: string; search?: string }>;
}) {
  const params = await searchParams;
  const admin = createAdminClient();
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const perPage = 20;
  const offset = (page - 1) * perPage;

  let query = admin
    .from("activity_log")
    .select("*, profiles:user_id(full_name, role)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + perPage - 1);

  if (params.action) {
    query = query.eq("action", params.action);
  }
  if (params.entity) {
    query = query.eq("entity_type", params.entity);
  }
  if (params.from) {
    query = query.gte("created_at", params.from);
  }
  if (params.to) {
    query = query.lte("created_at", `${params.to}T23:59:59`);
  }
  if (params.search) {
    query = query.or(`action.ilike.%${params.search}%,entity_type.ilike.%${params.search}%`);
  }

  const { data: entries, count } = await query;

  // Get distinct action types and entity types for filter dropdowns
  const [actionsRes, entitiesRes] = await Promise.all([
    admin.from("activity_log").select("action").limit(500),
    admin.from("activity_log").select("entity_type").limit(500),
  ]);

  const actionTypes = [...new Set((actionsRes.data || []).map((a) => a.action))].sort();
  const entityTypes = [...new Set((entitiesRes.data || []).map((e) => e.entity_type))].sort();

  return (
    <>
      <PageHeading title="Audit Log" subtitle={`${count || 0} total entries`} />
      <AuditLogTable
        entries={entries || []}
        totalCount={count || 0}
        currentPage={page}
        perPage={perPage}
        actionTypes={actionTypes}
        entityTypes={entityTypes}
        filters={{
          action: params.action || "",
          entity: params.entity || "",
          from: params.from || "",
          to: params.to || "",
          search: params.search || "",
        }}
      />
    </>
  );
}
