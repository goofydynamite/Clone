import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ExpenseManager from "./ExpenseManager";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [expensesRes, projectsRes] = await Promise.all([
    adminSupabase.from("expenses").select("*, projects:project_id(title)").eq("owner_id", ownerId).order("date", { ascending: false }),
    adminSupabase.from("projects").select("id, title").eq("owner_id", ownerId).order("title"),
  ]);

  const expenses = expensesRes.data || [];
  const projects = projectsRes.data || [];

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  // Group by category
  const byCategory: Record<string, number> = {};
  expenses.forEach((e) => {
    const cat = e.category || "general";
    byCategory[cat] = (byCategory[cat] || 0) + Number(e.amount);
  });

  return (
    <>
      <PageHeading
        title="Expenses"
        subtitle={`${formatINR(totalExpenses)} total`}
        actions={
          <Link
            href="/admin/finance"
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            ← Finance
          </Link>
        }
      />

      {/* Category breakdown */}
      {Object.keys(byCategory).length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {Object.entries(byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, amount]) => (
              <div
                key={cat}
                className="border border-[var(--line)] rounded-xl p-4 bg-[var(--bg-alt)]"
              >
                <p className="eyebrow mb-2">{cat.replace(/_/g, " ")}</p>
                <p className="font-mono text-sm">{formatINR(amount)}</p>
              </div>
            ))}
        </div>
      )}

      <ExpenseManager expenses={expenses} projects={projects} />
    </>
  );
}
