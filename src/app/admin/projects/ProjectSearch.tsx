"use client";

import { useState } from "react";
import Link from "next/link";
import DataTable from "@/components/admin-dashboard/DataTable";
import AvatarCircle from "@/components/admin-dashboard/AvatarCircle";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import ProgressBar from "@/components/admin-dashboard/ProgressBar";
import { timeAgo } from "@/lib/format";

type Project = {
  id: string;
  title: string;
  status: string;
  created_at: string;
  profiles: { full_name: string } | null;
};

const allStatuses = ["kickoff", "research", "design", "development", "review", "launched"];
const statusFilters = ["all", ...allStatuses];

export default function ProjectSearch({ projects }: { projects: Project[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = projects.filter((p) => {
    const matchesSearch = !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.profiles?.full_name || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <DataTable
      columns={[
        { key: "project", label: "Project", width: "2fr" },
        { key: "progress", label: "Progress", width: "1fr" },
        { key: "status", label: "Status", width: "1fr" },
        { key: "created", label: "Created", width: "1fr", align: "right" },
      ]}
      filters={
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or client..." className="glass-input flex-1" />
          <div className="flex gap-1 overflow-x-auto">
            {statusFilters.map((s) => {
              const count = s === "all" ? projects.length : projects.filter((p) => p.status === s).length;
              if (s !== "all" && count === 0) return null;
              return (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`pill-tab ${statusFilter === s ? "pill-tab-active" : "pill-tab-inactive"}`}>
                  {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      }
      isEmpty={filtered.length === 0}
      emptyMessage={search || statusFilter !== "all" ? "No projects match your filters" : "No projects yet."}
    >
      {filtered.map((project) => {
        const currentIndex = allStatuses.indexOf(project.status);
        const progress = Math.round(((currentIndex + 1) / allStatuses.length) * 100);
        return (
          <div key={project.id}>
            <Link href={`/admin/projects/${project.id}`}
            className="table-row hidden md:grid items-center px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors group"
            style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr" }}>
            <div className="flex items-center gap-3">
              <AvatarCircle name={project.profiles?.full_name || project.title} size="md" />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">
                  {project.title}
                </p>
                <p className="text-[11px] text-[var(--muted)]">{project.profiles?.full_name || "Unassigned"}</p>
              </div>
            </div>
            <div>
              <ProgressBar value={progress} label={`${progress}%`} />
            </div>
            <div>
              <StatusBadge status={project.status} pulse={project.status !== "launched"} />
            </div>
            <div className="text-right">
              <p className="text-[12px] text-[var(--muted)]">{timeAgo(project.created_at)}</p>
            </div>
          </Link>
          {/* Mobile row */}
          <Link href={`/admin/projects/${project.id}`}
            className="md:hidden flex items-center justify-between px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors group">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <AvatarCircle name={project.profiles?.full_name || project.title} size="md" />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">
                  {project.title}
                </p>
                <p className="text-[11px] text-[var(--muted)]">{project.profiles?.full_name || "Unassigned"}</p>
              </div>
            </div>
            <StatusBadge status={project.status} />
          </Link>
          </div>
        );
      })}
    </DataTable>
  );
}
