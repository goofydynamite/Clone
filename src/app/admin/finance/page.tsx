import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import IconStatCard from "@/components/admin-dashboard/IconStatCard";
import FinanceDashboard from "./FinanceDashboard";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [invoicesRes, paymentsRes, expensesRes, clientsRes] = await Promise.all([
    adminSupabase.from("invoices").select("*").eq("owner_id", ownerId).order("created_at", { ascending: false }),
    adminSupabase.from("payments").select("*, profiles:client_id(full_name)").eq("owner_id", ownerId).eq("status", "success").order("created_at", { ascending: false }),
    adminSupabase.from("expenses").select("*").eq("owner_id", ownerId).order("date", { ascending: false }),
    adminSupabase.from("profiles").select("id, full_name").eq("role", "client").eq("owner_id", ownerId),
  ]);

  const invoices = invoicesRes.data || [];
  const payments = paymentsRes.data || [];
  const expenses = expensesRes.data || [];
  const clients = clientsRes.data || [];

  // Calculate totals
  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const netProfit = totalRevenue - totalExpenses;
  const outstanding = invoices
    .filter((i) => i.status === "sent" || i.status === "overdue")
    .reduce((sum, i) => sum + Number(i.total), 0);

  // Monthly data (last 12 months)
  const monthlyData: { month: string; monthKey: string; revenue: number; expenses: number }[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const monthLabel = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

    monthlyData.push({
      month: monthLabel,
      monthKey,
      revenue: payments.filter((p) => p.created_at.startsWith(monthKey)).reduce((sum, p) => sum + Number(p.amount), 0),
      expenses: expenses.filter((e) => e.date?.startsWith(monthKey)).reduce((sum, e) => sum + Number(e.amount), 0),
    });
  }

  // Revenue by client
  const clientRevenue: Record<string, { name: string; revenue: number; paid: number; pending: number }> = {};
  invoices.forEach((inv) => {
    if (!inv.client_id) return;
    if (!clientRevenue[inv.client_id]) {
      const client = clients.find((c) => c.id === inv.client_id);
      clientRevenue[inv.client_id] = { name: client?.full_name || "Unknown", revenue: 0, paid: 0, pending: 0 };
    }
    if (inv.status === "paid") {
      clientRevenue[inv.client_id].revenue += Number(inv.total);
      clientRevenue[inv.client_id].paid += 1;
    } else if (inv.status === "sent" || inv.status === "overdue") {
      clientRevenue[inv.client_id].pending += 1;
    }
  });

  const clientBreakdown = Object.values(clientRevenue).sort((a, b) => b.revenue - a.revenue);

  // Expense by category
  const expenseByCategory: Record<string, number> = {};
  expenses.forEach((e) => {
    const cat = e.category || "general";
    expenseByCategory[cat] = (expenseByCategory[cat] || 0) + Number(e.amount);
  });

  return (
    <>
      <PageHeading
        title="Finance"
        subtitle="Revenue, expenses, and profit"
        actions={
          <div className="flex items-center gap-3">
            <Link href="/admin/finance/expenses" className="btn-glass">
              Manage Expenses
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <IconStatCard label="Total Revenue" value={formatINR(totalRevenue)} icon="TrendingUp"
          iconColor="from-emerald-500/20 to-emerald-600/10 text-emerald-400" />
        <IconStatCard label="Total Expenses" value={formatINR(totalExpenses)} icon="ArrowDownCircle"
          iconColor="from-red-500/20 to-red-600/10 text-red-400" />
        <IconStatCard
          label="Net Profit"
          value={formatINR(netProfit)}
          icon="IndianRupee"
          iconColor="from-blue-500/20 to-blue-600/10 text-blue-400"
          subtitle={totalRevenue > 0 ? `${Math.round((netProfit / totalRevenue) * 100)}% margin` : undefined}
        />
        <IconStatCard
          label="Outstanding"
          value={formatINR(outstanding)}
          icon="Clock"
          iconColor="from-amber-500/20 to-amber-600/10 text-amber-400"
          accent={outstanding > 0}
          subtitle={`${invoices.filter((i) => i.status === "sent" || i.status === "overdue").length} invoices`}
        />
      </div>

      <FinanceDashboard
        monthlyData={monthlyData}
        recentPayments={payments.slice(0, 10)}
        allPayments={payments}
        invoices={invoices}
        expenses={expenses}
        clientBreakdown={clientBreakdown}
        expenseByCategory={expenseByCategory}
      />
    </>
  );
}
