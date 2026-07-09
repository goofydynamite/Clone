"use client";

import { useState, useEffect } from "react";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";
import Link from "next/link";

type CannedResponse = {
  id: string;
  name: string;
  category: string;
  body: string;
  sort_order: number;
};

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "bug", label: "Bug Reports" },
  { value: "feature", label: "Feature Requests" },
  { value: "billing", label: "Billing" },
  { value: "access", label: "Access / Login" },
  { value: "content", label: "Content" },
  { value: "design", label: "Design" },
];

export default function CannedResponsesPage() {
  const [responses, setResponses] = useState<CannedResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("general");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CannedResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchResponses = async () => {
    const res = await fetch("/api/canned-responses");
    const data = await res.json();
    setResponses(data.responses || []);
    setLoading(false);
  };

  useEffect(() => { fetchResponses(); }, []);

  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setName("");
    setCategory("general");
    setBody("");
  };

  const handleEdit = (r: CannedResponse) => {
    setEditId(r.id);
    setName(r.name);
    setCategory(r.category);
    setBody(r.body);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name || !body) return;
    setSaving(true);

    if (editId) {
      await fetch("/api/canned-responses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editId, name, category, body }),
      });
    } else {
      await fetch("/api/canned-responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, body }),
      });
    }

    setSaving(false);
    resetForm();
    fetchResponses();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await fetch("/api/canned-responses", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deleteTarget.id }),
    });
    setDeleting(false);
    setDeleteTarget(null);
    fetchResponses();
  };

  return (
    <>
      <PageHeading
        title="Canned Responses"
        subtitle="Pre-written reply templates for support tickets"
        actions={
          <Link href="/admin/settings" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Settings
          </Link>
        }
      />

      <div className="max-w-3xl">
        <button onClick={() => { resetForm(); setShowForm(!showForm); }} className="btn-accent mb-6">
          {showForm ? "Cancel" : "+ New Template"}
        </button>

        {showForm && (
          <div className="glass-card p-6 mb-8">
            <p className="eyebrow mb-4">{editId ? "Edit Template" : "New Template"}</p>
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="eyebrow block mb-2">Name</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Bug Acknowledged" className="glass-input w-full" />
                </div>
                <div>
                  <label className="eyebrow block mb-2">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="glass-select w-full">
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="eyebrow block mb-2">Response Body</label>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6}
                  placeholder="Write the template response. Use [brackets] for placeholders."
                  className="glass-input w-full resize-none" />
              </div>
              <button onClick={handleSave} disabled={saving || !name || !body}
                className="btn-accent w-fit disabled:opacity-50">
                {saving ? "Saving..." : editId ? "Update Template" : "Create Template"}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="glass-card p-5 h-20 animate-pulse" />)}
          </div>
        ) : responses.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-4">📋</p>
            <p className="text-[var(--fg)] font-semibold mb-2">No canned responses</p>
            <p className="text-[var(--muted)] text-sm">Create templates to speed up ticket replies.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {responses.map((r) => (
              <div key={r.id} className="flex items-start justify-between py-5 border-t border-[var(--line)]">
                <div className="min-w-0 flex-1 mr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm">{r.name}</span>
                    <span className="text-[8px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-alt)] text-[var(--muted)]">
                      {r.category}
                    </span>
                  </div>
                  <p className="text-[var(--muted)] text-xs leading-relaxed line-clamp-2">{r.body}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => handleEdit(r)} className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">Edit</button>
                  <button onClick={() => setDeleteTarget(r)} className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors">Delete</button>
                </div>
              </div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        variant="simple"
        title="Delete template"
        description={`"${deleteTarget?.name}" will be permanently removed.`}
        confirmText="Delete"
        loading={deleting}
      />
    </>
  );
}
