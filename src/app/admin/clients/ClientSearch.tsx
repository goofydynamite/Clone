"use client";

import { useState } from "react";
import Link from "next/link";
import DataTable from "@/components/admin-dashboard/DataTable";
import AvatarCircle from "@/components/admin-dashboard/AvatarCircle";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import { formatINR, timeAgo } from "@/lib/format";
import { downloadCSV } from "@/lib/csv-export";
import { Download } from "lucide-react";

type Client = {
  id: string;
  full_name: string | null;
  company: string | null;
  is_active: boolean | null;
  created_at: string;
  projectCount: number;
  activeProjects: number;
  outstanding: number;
  lifetimeValue: number;
};

export default function ClientSearch({ clients }: { clients: Client[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");

  const filtered = clients.filter((c) => {
    const matchesSearch = !search ||
      (c.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.company || "").toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" ||
      (filter === "active" && c.is_active !== false) ||
      (filter === "inactive" && c.is_active === false);
    return matchesSearch && matchesFilter;
  });

  const handleExportCSV = () => {
    const csvData = filtered.map((c) => ({
      name: c.full_name || "Unnamed",
      company: c.company || "",
      status: c.is_active !== false ? "Active" : "Inactive",
      projects: c.projectCount,
      active_projects: c.activeProjects,
      lifetime_value: c.lifetimeValue,
      outstanding: c.outstanding,
      joined: c.created_at,
    }));
    downloadCSV(csvData, "clients");
  };

  return (
    <DataTable
      columns={[
        { key: "name", label: "Name", width: "2fr" },
        { key: "health", label: "Health", width: "0.5fr" },
        { key: "projects", label: "Projects", width: "0.8fr" },
        { key: "ltv", label: "Lifetime Value", width: "1fr", align: "right" },
        { key: "outstanding", label: "Outstanding", width: "1fr", align: "right" },
        { key: "joined", label: "Joined", width: "0.8fr", align: "right" },
      ]}
      actions={
        <button onClick={handleExportCSV} className="btn-glass flex items-center gap-2 text-[11px]">
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or company..."
            className="glass-input flex-1"
          />
          <div className="flex gap-1">
            {(["all", "active", "inactive"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`pill-tab ${filter === f ? "pill-tab-active" : "pill-tab-inactive"}`}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      }
      isEmpty={filtered.length === 0}
      emptyMessage={search ? "No clients match your search" : "No clients yet. Create your first client to get started."}
    >
      {filtered.map((client) => (
        <div key={client.id}>
        <Link
          href={`/admin/clients/${client.id}`}
          className="table-row hidden md:grid items-center px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors group"
          style={{ gridTemplateColumns: "2fr 0.5fr 0.8fr 1fr 1fr 0.8fr" }}
        >
          <div className="flex items-center gap-3">
            <AvatarCircle name={client.full_name || "?"} size="md" />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">
                {client.full_name || "Unnamed"}
              </p>
              {client.company && (
                <p className="text-[11px] text-[var(--muted)] truncate">{client.company}</p>
              )}
            </div>
            {client.is_active === false && <StatusBadge status="inactive" />}
          </div>
          <div>
            <HealthDot outstanding={client.outstanding} activeProjects={client.activeProjects} />
          </div>
          <div>
            <p className="text-[13px] text-[var(--fg)]">{client.projectCount}</p>
            {client.activeProjects > 0 && (
              <p className="text-[11px] text-[var(--muted)]">{client.activeProjects} active</p>
            )}
          </div>
          <div className="text-right">
            {client.lifetimeValue > 0 ? (
              <p className="text-[13px] text-emerald-400 font-mono">{formatINR(client.lifetimeValue)}</p>
            ) : (
              <p className="text-[13px] text-[var(--muted)]">—</p>
            )}
          </div>
          <div className="text-right">
            {client.outstanding > 0 ? (
              <p className="text-[13px] text-[var(--accent)] font-mono">{formatINR(client.outstanding)}</p>
            ) : (
              <p className="text-[13px] text-[var(--muted)]">—</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-[12px] text-[var(--muted)]">{timeAgo(client.created_at)}</p>
          </div>
        </Link>
        {/* Mobile */}
        <Link href={`/admin/clients/${client.id}`}
          className="md:hidden flex items-center justify-between px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors group">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <AvatarCircle name={client.full_name || "?"} size="md" />
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--fg)] truncate">{client.full_name || "Unnamed"}</p>
              <p className="text-[11px] text-[var(--muted)]">{client.projectCount} projects</p>
            </div>
          </div>
          {client.outstanding > 0 && <p className="text-[13px] text-[var(--accent)]">{formatINR(client.outstanding)}</p>}
        </Link>
        </div>
      ))}
    </DataTable>
  );
}

function HealthDot({ outstanding, activeProjects }: { outstanding: number; activeProjects: number }) {
  // Red: overdue invoices
  // Yellow: active projects but no recent activity (we approximate with outstanding > 0 + active)
  // Green: active projects, no outstanding
  // Gray: no active projects
  let color = "#555"; // gray
  let label = "Idle";

  if (activeProjects > 0 && outstanding === 0) {
    color = "#22c55e"; label = "Healthy";
  } else if (activeProjects > 0 && outstanding > 0) {
    color = "#f59e0b"; label = "Attention";
  } else if (outstanding > 0) {
    color = "#ef4444"; label = "At Risk";
  }

  return (
    <div className="flex items-center gap-2" title={label}>
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      <span className="text-[10px] font-mono text-[var(--muted)]">{label}</span>
    </div>
  );
}
