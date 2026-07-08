import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import RecurringManager from "./RecurringManager";

export const dynamic = "force-dynamic";

export default async function RecurringInvoicesPage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [schedulesRes, clientsRes, projectsRes] = await Promise.all([
    adminSupabase.from("recurring_invoices").select("*, profiles:client_id(full_name)").eq("owner_id", ownerId).order("next_due_date"),
    adminSupabase.from("profiles").select("id, full_name").eq("role", "client").eq("owner_id", ownerId).order("full_name"),
    adminSupabase.from("projects").select("id, title, client_id").eq("owner_id", ownerId).order("title"),
  ]);

  return (
    <>
      <PageHeading
        title="Recurring Invoices"
        subtitle="Auto-generate invoices on a schedule"
        actions={
          <Link href="/admin/invoices" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Invoices
          </Link>
        }
      />
      <RecurringManager
        schedules={schedulesRes.data || []}
        clients={clientsRes.data || []}
        projects={projectsRes.data || []}
      />
    </>
  );
}
