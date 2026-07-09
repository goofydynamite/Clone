"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import DataTable from "@/components/admin-dashboard/DataTable";
import PillTabs from "@/components/admin-dashboard/PillTabs";
import { timeAgo } from "@/lib/format";

type Ticket = {
  id: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  created_at: string;
  client_id: string;
  client_name: string;
  projects: { title: string } | { title: string }[] | null;
};

type Project = { id: string; title: string };
type Client = { id: string; full_name: string | null };

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "in_progress", label: "In Progress" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
];

const PRIORITIES = ["low", "normal", "high", "urgent"];

export default function TicketsBoard({ tickets, projects, clients }: { tickets: Ticket[]; projects: Project[]; clients: Client[] }) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, priorityFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: tickets.length };
    for (const t of tickets) counts[t.status] = (counts[t.status] || 0) + 1;
    return counts;
  }, [tickets]);

  const columns = [
    { key: "subject", label: "Subject", width: "2fr" },
    { key: "client", label: "Client" },
    { key: "priority", label: "Priority" },
    { key: "status", label: "Status" },
    { key: "created", label: "Created", align: "right" as const },
  ];

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
        <PillTabs
          tabs={STATUS_TABS.map((t) => ({ ...t, count: statusCounts[t.key] || 0 }))}
          activeTab={statusFilter}
          onChange={setStatusFilter}
        />
        <div className="flex items-center gap-3 mb-8">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="glass-select text-sm"
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <button onClick={() => setShowForm((v) => !v)} className="btn-accent whitespace-nowrap">
            {showForm ? "Cancel" : "+ New Ticket"}
          </button>
        </div>
      </div>

      {showForm && (
        <NewTicketForm
          projects={projects}
          clients={clients}
          onCreated={() => {
            setShowForm(false);
            router.refresh();
          }}
        />
      )}

      <DataTable columns={columns} isEmpty={filtered.length === 0} emptyMessage="No tickets match these filters">
        {filtered.map((t) => {
          const project = Array.isArray(t.projects) ? t.projects[0] : t.projects;
          return (
            <Link
              key={t.id}
              href={`/admin/tickets/${t.id}`}
              className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-2 md:gap-0 px-6 py-4 border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--bg-alt)] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--fg)] truncate">{t.subject}</p>
                {project?.title && <p className="text-[11px] text-[var(--muted)] mt-0.5 truncate">{project.title}</p>}
              </div>
              <div className="text-sm text-[var(--muted)] flex items-center">{t.client_name}</div>
              <div className="flex items-center">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">{t.priority}</span>
              </div>
              <div className="flex items-center">
                <StatusBadge status={t.status} />
              </div>
              <div className="flex items-center md:justify-end text-[11px] text-[var(--muted)]">
                {timeAgo(t.created_at)}
              </div>
            </Link>
          );
        })}
      </DataTable>
    </>
  );
}

function NewTicketForm({ projects, clients, onCreated }: { projects: Project[]; clients: Client[]; onCreated: () => void }) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [priority, setPriority] = useState("normal");
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        description,
        category,
        priority,
        client_id: clientId || undefined,
        project_id: projectId || undefined,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error || "Failed to create ticket");
      return;
    }
    setSubject("");
    setDescription("");
    setCategory("general");
    setPriority("normal");
    setClientId("");
    setProjectId("");
    onCreated();
  };

  return (
    <div className="glass-card p-6 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label htmlFor="tk-subject" className="eyebrow block mb-2">Subject</label>
          <input id="tk-subject" type="text" value={subject} onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Homepage layout issue" className="glass-input w-full" />
        </div>
        <div>
          <label htmlFor="tk-client" className="eyebrow block mb-2">Client</label>
          <select id="tk-client" value={clientId} onChange={(e) => setClientId(e.target.value)} className="glass-select w-full">
            <option value="">Unassigned</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tk-project" className="eyebrow block mb-2">Project (optional)</label>
          <select id="tk-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="glass-select w-full">
            <option value="">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="tk-category" className="eyebrow block mb-2">Category</label>
            <select id="tk-category" value={category} onChange={(e) => setCategory(e.target.value)} className="glass-select w-full">
              {["general", "bug", "billing", "feature_request", "technical"].map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tk-priority" className="eyebrow block mb-2">Priority</label>
            <select id="tk-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="glass-select w-full">
              {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="tk-desc" className="eyebrow block mb-2">Description</label>
          <textarea id="tk-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
            className="glass-input w-full resize-none" />
        </div>
      </div>
      {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
      <button onClick={handleSubmit} disabled={saving || !subject.trim() || !description.trim()} className="btn-accent disabled:opacity-50">
        {saving ? "Creating..." : "Create Ticket"}
      </button>
    </div>
  );
}
