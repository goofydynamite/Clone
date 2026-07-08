import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import IconStatCard from "@/components/admin-dashboard/IconStatCard";
import InvoiceList from "./InvoiceList";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  const ownerId = await requireAdminOwnerId();
  const supabase = createAdminClient();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, profiles:client_id(full_name)")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  const all = invoices || [];
  const totalRevenue = all.filter((i) => i.status === "paid").reduce((sum, i) => sum + Number(i.total), 0);
  const totalPending = all.filter((i) => i.status === "sent" || i.status === "overdue").reduce((sum, i) => sum + Number(i.total), 0);
  const draftCount = all.filter((i) => i.status === "draft").length;

  return (
    <>
      <PageHeading
        title="Invoices"
        subtitle={`${all.length} total`}
        actions={
          <div className="flex items-center gap-3">
            <Link href="/admin/invoices/recurring" className="btn-glass">Recurring</Link>
            <Link href="/admin/invoices/new" className="btn-accent">+ New Invoice</Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <IconStatCard label="Revenue" value={formatINR(totalRevenue)} icon="TrendingUp"
          iconColor="from-emerald-500/20 to-emerald-600/10 text-emerald-400" />
        <IconStatCard label="Pending" value={formatINR(totalPending)} icon="Clock"
          iconColor="from-amber-500/20 to-amber-600/10 text-amber-400" accent={totalPending > 0} />
        <IconStatCard label="Drafts" value={draftCount} icon="FileText"
          iconColor="from-zinc-500/20 to-zinc-600/10 text-zinc-400" />
        <IconStatCard label="Total Invoices" value={all.length} icon="Receipt"
          iconColor="from-blue-500/20 to-blue-600/10 text-blue-400" />
      </div>

      <InvoiceList invoices={all} />
    </>
  );
}
