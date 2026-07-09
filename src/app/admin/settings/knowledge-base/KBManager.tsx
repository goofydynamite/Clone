"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Article = { id: string; title: string; content: string; category: string; published: boolean; created_at: string };

const CATEGORIES = ["Getting Started", "Projects", "Billing", "Documents", "Account", "Other"];

export default function KBManager({ articles }: { articles: Article[] }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Getting Started");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const router = useRouter();

  const handleCreate = async () => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    await fetch("/api/kb", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, content, category }) });
    setSaving(false); setShowForm(false); setTitle(""); setContent(""); setCategory("Getting Started");
    router.refresh();
  };

  const handleToggle = async (id: string, published: boolean) => {
    await fetch("/api/kb", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, published: !published }) });
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    await fetch("/api/kb", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    router.refresh();
  };

  const startEdit = (a: Article) => { setEditingId(a.id); setEditTitle(a.title); setEditContent(a.content); setEditCategory(a.category); };

  const handleEditSave = async () => {
    if (!editingId) return;
    setEditSaving(true);
    await fetch("/api/kb", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingId, title: editTitle, content: editContent, category: editCategory }) });
    setEditSaving(false); setEditingId(null);
    router.refresh();
  };

  return (
    <>
      <button onClick={() => setShowForm(!showForm)} className="btn-accent mb-8">{showForm ? "Cancel" : "+ New Article"}</button>

      {showForm && (
        <div className="glass-card p-6 mb-8 max-w-2xl">
          <p className="eyebrow mb-4">New Article</p>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="col-span-2">
              <label className="eyebrow block mb-2">Title</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. How do I approve a deliverable?" className="glass-input w-full" />
            </div>
            <div>
              <label className="eyebrow block mb-2">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="glass-select w-full">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="eyebrow block mb-2">Content</label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} placeholder="Write the answer..." className="glass-input w-full resize-none" />
          </div>
          <button onClick={handleCreate} disabled={saving || !title.trim() || !content.trim()} className="btn-accent disabled:opacity-50">
            {saving ? "Creating..." : "Publish Article"}
          </button>
        </div>
      )}

      {articles.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">📚</p>
          <p className="text-[var(--fg)] font-semibold mb-2">No articles yet</p>
          <p className="text-[var(--muted)] text-sm">Create help articles that clients can browse in the portal.</p>
        </div>
      ) : (
        <div className="flex flex-col max-w-2xl">
          {articles.map((a) => (
            <div key={a.id} className="border-t border-[var(--line)]">
              <div className="flex items-center justify-between py-5">
                <div className="min-w-0 flex-1 mr-4">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="text-sm font-medium">{a.title}</p>
                    <span className="text-[8px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">{a.category}</span>
                    {!a.published && <span className="text-[8px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-alt)] text-[var(--muted)]">Draft</span>}
                  </div>
                  <p className="text-xs text-[var(--muted)] truncate">{a.content.slice(0, 100)}...</p>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => startEdit(a)} className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">Edit</button>
                  <button onClick={() => handleToggle(a.id, a.published)} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
                    {a.published ? "Unpublish" : "Publish"}
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors">Delete</button>
                </div>
              </div>
              {editingId === a.id && (
                <div className="pb-5">
                  <div className="p-5 rounded-xl bg-[var(--bg-alt)]/30 border border-[var(--line)]">
                    <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="glass-input w-full mb-3" />
                    <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="glass-select w-full mb-3">
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={6} className="glass-input w-full resize-none mb-3" />
                    <div className="flex gap-2">
                      <button onClick={handleEditSave} disabled={editSaving} className="btn-accent disabled:opacity-50 text-xs px-4 py-2">{editSaving ? "Saving..." : "Save"}</button>
                      <button onClick={() => setEditingId(null)} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-4 py-2 transition-colors">Cancel</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}
    </>
  );
}
