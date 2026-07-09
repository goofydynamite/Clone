"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import RevenueAreaChart from "@/components/admin-dashboard/RevenueAreaChart";
import InvoiceBarChart from "@/components/admin-dashboard/InvoiceBarChart";
import { downloadCSV } from "@/lib/csv-export";
import { formatINR } from "@/lib/format";

type MonthData = { month: string; monthKey: string; revenue: number; expenses: number };
type Payment = {
  id: string; amount: number; currency: string; method: string;
  razorpay_payment_id: string | null; transaction_id: string | null;
  invoice_id: string; client_id: string; created_at: string; status?: string;
  profiles: { full_name: string | null } | null;
};
type Invoice = {
  id: string; invoice_number: string; total: number; status: string;
  client_id: string; due_date: string | null; created_at: string;
  subtotal?: number; tax_amount?: number; discount?: number; currency?: string; paid_at?: string | null;
};
type Expense = {
  id: string; description: string; amount: number; currency: string;
  category: string; date: string; project_id: string | null; created_at: string;
};
type ClientBreakdown = { name: string; revenue: number; paid: number; pending: number };

type Props = {
  monthlyData: MonthData[];
  recentPayments: Payment[];
  allPayments: Payment[];
  invoices: Invoice[];
  expenses: Expense[];
  clientBreakdown: ClientBreakdown[];
  expenseByCategory: Record<string, number>;
};

export default function FinanceDashboard({
  monthlyData, recentPayments, allPayments, invoices, expenses, clientBreakdown, expenseByCategory,
}: Props) {
  const getInvoiceNumber = (invoiceId: string) => invoices.find((i) => i.id === invoiceId)?.invoice_number || "—";
  const totalExpenseAmount = Object.values(expenseByCategory).reduce((s, v) => s + v, 0);

  const revenuePoints = monthlyData.map((m) => ({ label: m.month, value: m.revenue }));
  const expensePoints = monthlyData.map((m) => ({ label: m.month, value: m.expenses }));

  const exportInvoicesCSV = () => {
    const rows = invoices.map((inv) => ({
      "Invoice #": inv.invoice_number,
      Status: inv.status,
      Subtotal: inv.subtotal ?? "",
      Tax: inv.tax_amount ?? "",
      Discount: inv.discount ?? "",
      Total: inv.total,
      Currency: inv.currency ?? "INR",
      "Due Date": inv.due_date || "",
      "Paid At": inv.paid_at || "",
      "Created At": inv.created_at,
    }));
    downloadCSV(rows, "invoices");
  };

  const exportPaymentsCSV = () => {
    const rows = allPayments.map((p) => ({
      "Invoice #": getInvoiceNumber(p.invoice_id),
      Client: p.profiles?.full_name || "",
      Amount: p.amount,
      Currency: p.currency,
      Method: p.method,
      "Transaction ID": p.razorpay_payment_id || p.transaction_id || "",
      Date: p.created_at,
    }));
    downloadCSV(rows, "payments");
  };

  const exportExpensesCSV = () => {
    const rows = expenses.map((e) => ({
      Description: e.description,
      Amount: e.amount,
      Currency: e.currency,
      Category: e.category,
      Date: e.date,
    }));
    downloadCSV(rows, "expenses");
  };

  return (
    <>
      {/* Export buttons */}
      <div className="flex flex-wrap gap-3 mb-10">
        <a href="/api/finance/report" target="_blank" rel="noreferrer" className="btn-accent">
          Download PDF Report
        </a>
        <button onClick={exportInvoicesCSV} className="btn-glass">Export Invoices CSV</button>
        <button onClick={exportPaymentsCSV} className="btn-glass">Export Payments CSV</button>
        <button onClick={exportExpensesCSV} className="btn-glass">Export Expenses CSV</button>
      </div>

      {/* Revenue vs Expenses charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <div>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-3 h-3 rounded-sm bg-[var(--accent)]" />
            <p className="eyebrow">Revenue by Month</p>
          </div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} className="glass-card p-6">
            <RevenueAreaChart data={revenuePoints} height={220} />
          </motion.div>
        </div>
        <div>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-3 h-3 rounded-sm bg-red-500/60" />
            <p className="eyebrow">Expenses by Month</p>
          </div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut", delay: 0.05 }} className="glass-card p-6">
            <InvoiceBarChart data={expensePoints} height={220} />
          </motion.div>
        </div>
      </div>

      {/* Two-column: client breakdown + expense categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {/* Revenue by client */}
        <div>
          <p className="eyebrow mb-6">Revenue by Client</p>
          {clientBreakdown.length === 0 ? (
            <p className="text-[var(--muted)] text-sm">No revenue data yet.</p>
          ) : (
            <div className="glass-card overflow-hidden">
              {clientBreakdown.map((c, i) => {
                const maxClientRev = clientBreakdown[0]?.revenue || 1;
                const barWidth = (c.revenue / maxClientRev) * 100;
                return (
                  <div key={i} className="px-5 py-4 border-b border-[var(--line)] last:border-b-0">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{c.name}</span>
                      <span className="font-mono text-sm">{formatINR(c.revenue)}</span>
                    </div>
                    <div className="h-1.5 bg-[var(--bg-alt)] rounded-full overflow-hidden">
                      <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${barWidth}%` }} />
                    </div>
                    <p className="ui-label text-[var(--muted)] mt-1.5">
                      {c.paid} paid{c.pending > 0 ? ` · ${c.pending} pending` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expense categories */}
        <div>
          <p className="eyebrow mb-6">Expenses by Category</p>
          {Object.keys(expenseByCategory).length === 0 ? (
            <p className="text-[var(--muted)] text-sm">No expenses recorded.</p>
          ) : (
            <div className="glass-card overflow-hidden">
              {Object.entries(expenseByCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, amount]) => {
                  const pct = totalExpenseAmount > 0 ? Math.round((amount / totalExpenseAmount) * 100) : 0;
                  return (
                    <div key={cat} className="px-5 py-4 border-b border-[var(--line)] last:border-b-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm capitalize">{cat.replace(/_/g, " ")}</span>
                        <div className="flex items-center gap-3">
                          <span className="ui-label text-[var(--muted)]">{pct}%</span>
                          <span className="font-mono text-sm">{formatINR(amount)}</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[var(--bg-alt)] rounded-full overflow-hidden">
                        <div className="h-full bg-red-500/60 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* Recent payments */}
      <div className="mb-12">
        <p className="eyebrow mb-6">Recent Payments</p>
        {recentPayments.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-4">◇</p>
            <p className="text-[var(--fg)] font-semibold mb-2">No payments yet</p>
            <p className="text-[var(--muted)] text-sm">Payments will appear here as clients pay their invoices.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {recentPayments.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.03 }}>
                <Link href={`/admin/invoices/${p.invoice_id}`}
                  className="group flex items-center justify-between py-4 border-t border-[var(--line)] hover:bg-[var(--bg-alt)] -mx-3 px-3 rounded-lg transition-colors">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold group-hover:text-[var(--accent)] transition-colors">
                        {formatINR(Number(p.amount))}
                      </span>
                      <span className="ui-label text-[var(--muted)]">via {p.method}</span>
                      {p.profiles?.full_name && (
                        <span className="ui-label text-[var(--muted)]">· {p.profiles.full_name}</span>
                      )}
                    </div>
                    <p className="ui-label text-[var(--muted)] mt-0.5">
                      {getInvoiceNumber(p.invoice_id)}
                      {p.razorpay_payment_id ? ` · ${p.razorpay_payment_id}` : ""}
                    </p>
                  </div>
                  <span className="ui-label text-[var(--muted)]">
                    {new Date(p.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </Link>
              </motion.div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>

      {/* Overdue invoices */}
      {invoices.filter((i) => i.status === "overdue").length > 0 && (
        <div>
          <p className="eyebrow mb-6">Overdue Invoices</p>
          <div className="flex flex-col">
            {invoices.filter((i) => i.status === "overdue").map((inv) => (
              <Link key={inv.id} href={`/admin/invoices/${inv.id}`}
                className="group flex items-center justify-between py-4 border-t border-[var(--line)] hover:bg-[var(--bg-alt)] -mx-3 px-3 rounded-lg transition-colors">
                <div className="flex items-center gap-3">
                  <span className="group-hover:text-[var(--accent)] transition-colors">{inv.invoice_number}</span>
                  <StatusBadge status="overdue" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-red-400">{formatINR(Number(inv.total))}</span>
                  {inv.due_date && (
                    <span className="ui-label text-[var(--muted)]">
                      Due {new Date(inv.due_date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                    </span>
                  )}
                </div>
              </Link>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        </div>
      )}
    </>
  );
}
