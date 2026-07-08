"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import { PROJECT_TEMPLATES } from "@/lib/project-templates";
import { LayoutTemplate, X } from "lucide-react";

const statuses = ["kickoff", "research", "design", "development", "review", "launched"];

export default function NewProjectPage() {
  const searchParams = useSearchParams();

  const preselectedClient = searchParams.get("client") || "";
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState(preselectedClient);
  const [status, setStatus] = useState("kickoff");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [clients, setClients] = useState<{ id: string; full_name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase.from("profiles").select("id, full_name").eq("role", "client");
      if (data) setClients(data);
    };
    load();
  }, []);

  const handleTemplateSelect = (templateId: string) => {
    if (!templateId) return;
    const template = PROJECT_TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      setDeliverables(template.deliverables);
    }
  };

  const addDeliverable = () => {
    const trimmed = newDeliverable.trim();
    if (trimmed && !deliverables.includes(trimmed)) {
      setDeliverables((prev) => [...prev, trimmed]);
      setNewDeliverable("");
    }
  };

  const removeDeliverable = (index: number) => {
    setDeliverables((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        client_id: clientId || null,
        status,
        description,
        notes,
        deliverables: deliverables.length > 0 ? deliverables : undefined,
      }),
    });

    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed to create project"); setLoading(false); return; }
    router.push("/admin/projects");
  };

  return (
    <>
      <PageHeading
        title="New Project"
        actions={
          <Link href="/admin/projects" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            Cancel
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="max-w-2xl flex flex-col gap-6">
        <div>
          <label htmlFor="title" className="eyebrow block mb-2">Project Title</label>
          <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
            className="glass-input w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="client" className="eyebrow block mb-2">Client</label>
            <select id="client" value={clientId} onChange={(e) => setClientId(e.target.value)}
              className="glass-select w-full">
              <option value="">Unassigned</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="eyebrow block mb-2">Status</label>
            <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}
              className="glass-select w-full">
              {statuses.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
        </div>

        {/* Template selector */}
        <div>
          <label htmlFor="template" className="eyebrow block mb-2">
            <span className="flex items-center gap-2">
              <LayoutTemplate className="w-3.5 h-3.5" />
              Create from Template
            </span>
          </label>
          <select
            id="template"
            onChange={(e) => handleTemplateSelect(e.target.value)}
            className="glass-select w-full"
            defaultValue=""
          >
            <option value="">Select a template...</option>
            {PROJECT_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.deliverables.length} deliverables)
              </option>
            ))}
          </select>
        </div>

        {/* Deliverables */}
        <div>
          <label className="eyebrow block mb-2">Deliverables</label>
          {deliverables.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {deliverables.map((d, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[12px] text-[var(--fg)]"
                >
                  {d}
                  <button
                    type="button"
                    onClick={() => removeDeliverable(i)}
                    className="text-[var(--muted)] hover:text-red-400 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={newDeliverable}
              onChange={(e) => setNewDeliverable(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDeliverable(); } }}
              placeholder="Add a deliverable..."
              className="glass-input flex-1"
            />
            <button type="button" onClick={addDeliverable} className="btn-glass">
              Add
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="desc" className="eyebrow block mb-2">Description</label>
          <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
            className="glass-input w-full resize-none" />
        </div>
        <div>
          <label htmlFor="notes" className="eyebrow block mb-2">Internal Notes</label>
          <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
            className="glass-input w-full resize-none" />
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button type="submit" disabled={loading}
          className="btn-accent w-fit disabled:opacity-50">
          {loading ? "Creating..." : "Create Project →"}
        </button>
      </form>
    </>
  );
}
