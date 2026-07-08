"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DataTable from "@/components/admin-dashboard/DataTable";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import { formatINR, timeAgo } from "@/lib/format";
import { downloadCSV } from "@/lib/csv-export";
import { Download } from "lucide-react";

type Invoice = {
  id: string;
  invoice_number: string;
  total: number;
  status: string;
  due_date: string | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

const statusFilters = ["all", "draft", "sent", "paid", "overdue", "partial", "cancelled"];

export default function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const router = useRouter();

  const filtered = invoices.filter((inv) => {
    const matchesFilter = filter === "all" || inv.status === filter;
    const matchesSearch = !search ||
      inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      (inv.profiles?.full_name || "").toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const toggleSelect = (id: string) => {
    setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };

  const handleBulkAction = async (status: string) => {
    if (selected.size === 0) return;
    setBulkLoading(true);
    await fetch("/api/invoices/bulk", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: Array.from(selected), status }),
    });
    setSelected(new Set());
    setBulkLoading(false);
    router.refresh();
  };

  const handleExportCSV = () => {
    const csvData = filtered.map((inv) => ({
      invoice_number: inv.invoice_number,
      client: inv.profiles?.full_name || "Unknown",
      amount: inv.total,
      status: inv.status,
      due_date: inv.due_date || "",
      created_at: inv.created_at,
    }));
    downloadCSV(csvData, "invoices");
  };

  return (
    <>
      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="glass-card p-4 flex items-center gap-3 mb-4">
          <span className="text-[12px] font-mono text-[var(--fg)]">{selected.size} selected</span>
          <button onClick={() => handleBulkAction("overdue")} disabled={bulkLoading} className="btn-danger text-[10px] py-2 px-3">Mark Overdue</button>
          <button onClick={() => handleBulkAction("paid")} disabled={bulkLoading} className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 hover:text-emerald-300 px-3 py-2">Mark Paid</button>
          <button onClick={() => setSelected(new Set())} className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] hover:text-[var(--fg)] px-3 py-2 ml-auto">Clear</button>
        </div>
      )}

      <DataTable
        columns={[
          { key: "invoice", label: "Invoice", width: "2fr" },
          { key: "client", label: "Client", width: "1.5fr" },
          { key: "amount", label: "Amount", width: "1fr", align: "right" },
          { key: "status", label: "Status", width: "1fr" },
          { key: "due", label: "Due", width: "1fr", align: "right" },
        ]}
        actions={
          <button onClick={handleExportCSV} className="btn-glass flex items-center gap-2 text-[11px]">
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        }
        filters={
          <div className="flex flex-col sm:flex-row gap-3">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by invoice # or client..." className="glass-input flex-1" />
            <div className="flex gap-1 overflow-x-auto">
              {statusFilters.map((s) => {
                const count = s === "all" ? invoices.length : invoices.filter((i) => i.status === s).length;
                if (s !== "all" && count === 0) return null;
                return (
                  <button key={s} onClick={() => setFilter(s)}
                    className={`pill-tab ${filter === s ? "pill-tab-active" : "pill-tab-inactive"}`}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>
        }
        isEmpty={filtered.length === 0}
        emptyMessage={search || filter !== "all" ? "No invoices match your filters" : "No invoices yet."}
      >
        {filtered.map((inv) => (
          <div key={inv.id}>
          <div className="table-row hidden md:grid items-center px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors group"
            style={{ gridTemplateColumns: "2fr 1.5fr 1fr 1fr 1fr" }}>
            <div className="flex items-center gap-3">
              <input type="checkbox" checked={selected.has(inv.id)} onChange={() => toggleSelect(inv.id)}
                className="w-4 h-4 accent-[var(--accent)] rounded" />
              <Link href={`/admin/invoices/${inv.id}`} className="text-[13px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                {inv.invoice_number}
              </Link>
            </div>
            <div>
              <p className="text-[13px] text-[var(--muted)]">{inv.profiles?.full_name || "Unknown"}</p>
            </div>
            <div className="text-right">
              <p className="text-[13px] font-mono text-[var(--fg)]">{formatINR(Number(inv.total))}</p>
            </div>
            <div>
              <StatusBadge status={inv.status} pulse={inv.status === "overdue"} />
            </div>
            <div className="text-right">
              <p className="text-[12px] text-[var(--muted)]">
                {inv.due_date ? timeAgo(inv.due_date) : "—"}
              </p>
            </div>
          </div>
          {/* Mobile */}
          <div className="md:hidden flex items-center justify-between px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <input type="checkbox" checked={selected.has(inv.id)} onChange={() => toggleSelect(inv.id)}
                className="w-4 h-4 accent-[var(--accent)] rounded" />
              <Link href={`/admin/invoices/${inv.id}`} className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--fg)]">{inv.invoice_number}</p>
                <p className="text-[11px] text-[var(--muted)]">{inv.profiles?.full_name || "Unknown"}</p>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-[13px] font-mono text-[var(--fg)]">{formatINR(Number(inv.total))}</p>
              <StatusBadge status={inv.status} />
            </div>
          </div>
          </div>
        ))}
      </DataTable>
    </>
  );
}
