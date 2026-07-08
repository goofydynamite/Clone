"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import IconStatCard from "@/components/admin-dashboard/IconStatCard";
import { formatINR } from "@/lib/format";

type FinancialData = {
  revenue: number;
  expenses: number;
  profit: number;
  margin: number;
  invoices: { id: string; invoice_number: string; total: number; status: string; paid_at: string | null }[];
  expenseItems: { id: string; description: string; amount: number; category: string; date: string }[];
};

export default function ProjectFinancials({ projectId }: { projectId: string }) {
  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();

      const [invoicesRes, expensesRes] = await Promise.all([
        supabase.from("invoices").select("id, invoice_number, total, status, paid_at").eq("project_id", projectId),
        supabase.from("expenses").select("id, description, amount, category, date").eq("project_id", projectId),
      ]);

      const invoices = invoicesRes.data || [];
      const expenseItems = expensesRes.data || [];
      const revenue = invoices.filter(i => i.status === "paid").reduce((s, i) => s + Number(i.total), 0);
      const expenses = expenseItems.reduce((s, e) => s + Number(e.amount), 0);
      const profit = revenue - expenses;
      const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

      setData({ revenue, expenses, profit, margin, invoices, expenseItems });
      setLoading(false);
    };
    load();
  }, [projectId]);

  if (loading) return <p className="text-[var(--muted)] text-sm">Loading financials...</p>;
  if (!data) return <p className="text-[var(--muted)] text-sm">Failed to load.</p>;

  return (
    <div>
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <IconStatCard label="Revenue" value={formatINR(data.revenue)} icon="TrendingUp" iconColor="from-emerald-500/20 to-emerald-600/10 text-emerald-400" />
        <IconStatCard label="Expenses" value={formatINR(data.expenses)} icon="ArrowDownCircle" iconColor="from-red-500/20 to-red-600/10 text-red-400" />
        <IconStatCard label="Net Profit" value={formatINR(data.profit)} icon="IndianRupee" iconColor={data.profit >= 0 ? "from-blue-500/20 to-blue-600/10 text-blue-400" : "from-red-500/20 to-red-600/10 text-red-400"} />
        <IconStatCard label="Margin" value={`${data.margin}%`} icon="TrendingUp" iconColor="from-purple-500/20 to-purple-600/10 text-purple-400" />
      </div>

      {/* Invoices */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Invoices ({data.invoices.length})</p>
        {data.invoices.length === 0 ? (
          <p className="text-[var(--muted)] text-sm">No invoices for this project.</p>
        ) : (
          <div className="flex flex-col">
            {data.invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-3 border-t border-[var(--line)]">
                <div>
                  <p className="text-sm font-medium">{inv.invoice_number}</p>
                  {inv.paid_at && <p className="text-xs text-[var(--muted)]">Paid {new Date(inv.paid_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm">{formatINR(Number(inv.total))}</span>
                  <span className={`text-[8px] font-mono uppercase px-2 py-0.5 rounded ${inv.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"}`}>{inv.status}</span>
                </div>
              </div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>

      {/* Expenses */}
      <div>
        <p className="eyebrow mb-4">Expenses ({data.expenseItems.length})</p>
        {data.expenseItems.length === 0 ? (
          <p className="text-[var(--muted)] text-sm">No expenses tagged to this project.</p>
        ) : (
          <div className="flex flex-col">
            {data.expenseItems.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between py-3 border-t border-[var(--line)]">
                <div>
                  <p className="text-sm">{exp.description}</p>
                  <p className="text-xs text-[var(--muted)]">{exp.category} · {new Date(exp.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</p>
                </div>
                <span className="font-mono text-sm text-red-400">{formatINR(Number(exp.amount))}</span>
              </div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>
    </div>
  );
}
