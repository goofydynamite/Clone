"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Announcement = {
  id: string;
  message: string;
  type: string;
  active: boolean;
  created_at: string;
  expires_at: string | null;
};

const TEMPLATES = [
  { label: "Holiday Closure", emoji: "🎄", message: "We're closed Dec 25 - Jan 1. Happy holidays! We'll be back on Jan 2.", type: "info" },
  { label: "Maintenance", emoji: "🔧", message: "Scheduled maintenance on Saturday 2 AM - 4 AM IST. The portal may be briefly unavailable.", type: "warning" },
  { label: "New Feature", emoji: "🚀", message: "New: You can now raise support tickets directly from the portal! Check the Tickets section.", type: "success" },
  { label: "Payment Reminder", emoji: "💳", message: "Friendly reminder: Please check your Billing section for any pending invoices.", type: "warning" },
  { label: "Welcome", emoji: "👋", message: "Welcome to Elif Studio! Explore your dashboard to track projects, invoices, and more.", type: "info" },
  { label: "Feedback Request", emoji: "⭐", message: "We'd love your feedback! If your project is complete, please share your experience.", type: "info" },
  { label: "Urgent Notice", emoji: "⚠️", message: "Important: Please update your password if you haven't changed it recently.", type: "warning" },
  { label: "Celebration", emoji: "🎉", message: "We just hit a milestone! Thank you for being part of our journey.", type: "success" },
];

const EMOJIS = ["📢", "🎉", "🚀", "⚡", "💡", "🔥", "✨", "💜", "🎯", "📌", "🛠️", "💳", "📊", "🎄", "☀️", "🌙", "⚠️", "✅", "❤️", "👋"];

export default function AnnouncementManager({ announcements }: { announcements: Announcement[] }) {
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMessage, setEditMessage] = useState("");
  const [editType, setEditType] = useState("info");
  const [editExpires, setEditExpires] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const router = useRouter();

  const applyTemplate = (tpl: typeof TEMPLATES[number]) => {
    setMessage(tpl.message);
    setType(tpl.type);
  };

  const insertEmoji = (emoji: string) => {
    setMessage((prev) => prev + emoji);
    setShowEmojis(false);
  };

  const handleCreate = async () => {
    if (!message.trim()) return;
    setSaving(true);
    await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: message.trim(), type, expires_at: expiresAt || null }),
    });
    setSaving(false);
    setShowForm(false);
    setMessage("");
    setType("info");
    setExpiresAt("");
    router.refresh();
  };

  const handleToggle = async (id: string, currentActive: boolean) => {
    setTogglingId(id);
    await fetch("/api/announcements", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !currentActive }),
    });
    setTogglingId(null);
    router.refresh();
  };

  const startEdit = (a: Announcement) => {
    setEditingId(a.id);
    setEditMessage(a.message);
    setEditType(a.type);
    setEditExpires(a.expires_at ? a.expires_at.split("T")[0] : "");
  };

  const handleEditSave = async () => {
    if (!editingId || !editMessage.trim()) return;
    setEditSaving(true);
    await fetch("/api/announcements", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingId, message: editMessage.trim(), type: editType, expires_at: editExpires || null }),
    });
    setEditSaving(false);
    setEditingId(null);
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await fetch("/api/announcements", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setDeletingId(null);
    router.refresh();
  };

  return (
    <>
      <button onClick={() => setShowForm(!showForm)} className="btn-accent mb-8">
        {showForm ? "Cancel" : "+ New Announcement"}
      </button>

      {showForm && (
        <div className="glass-card p-6 mb-8 max-w-2xl">
          <p className="eyebrow mb-5">New Announcement</p>

          {/* Templates */}
          <div className="mb-5">
            <label className="eyebrow block mb-3">Quick Templates</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {TEMPLATES.map((tpl) => (
                <button key={tpl.label} onClick={() => applyTemplate(tpl)}
                  className="p-3 rounded-xl border border-[var(--line)] text-left hover:border-[var(--accent)]/30 transition-all group">
                  <span className="text-lg block mb-1">{tpl.emoji}</span>
                  <span className="text-[10px] font-mono text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">{tpl.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Message with emoji picker */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <label className="eyebrow">Message</label>
              <div className="relative">
                <button onClick={() => setShowEmojis(!showEmojis)}
                  className="text-sm hover:scale-110 transition-transform" title="Add emoji">
                  😀
                </button>
                {showEmojis && (
                  <div className="absolute right-0 top-full mt-2 p-3 rounded-xl border border-[var(--line)] bg-[var(--bg)] shadow-2xl z-20 w-[240px]">
                    <div className="grid grid-cols-5 gap-1">
                      {EMOJIS.map((e) => (
                        <button key={e} onClick={() => insertEmoji(e)}
                          className="w-10 h-10 rounded-lg hover:bg-[var(--bg-alt)] flex items-center justify-center text-lg transition-colors">
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3}
              placeholder="Type your announcement or pick a template above..."
              className="glass-input w-full resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div>
              <label className="eyebrow block mb-2">Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="glass-select w-full">
                <option value="info">ℹ️ Info (purple)</option>
                <option value="warning">⚠️ Warning (amber)</option>
                <option value="success">✅ Success (green)</option>
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-2">Expires (optional)</label>
              <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)}
                className="glass-input w-full" />
            </div>
          </div>

          {/* Preview */}
          {message.trim() && (
            <div className="mb-5">
              <label className="eyebrow block mb-2">Preview</label>
              <div className={`flex items-start gap-3 p-4 rounded-xl border ${
                type === "warning" ? "bg-amber-500/5 border-amber-500/15" :
                type === "success" ? "bg-green-500/5 border-green-500/15" :
                "bg-[var(--accent)]/5 border-[var(--accent)]/15"
              }`}>
                <span className="text-sm mt-0.5">
                  {type === "warning" ? "⚠️" : type === "success" ? "✅" : "ℹ️"}
                </span>
                <p className="text-sm leading-relaxed flex-1">{message}</p>
                <span className="text-[var(--muted)] text-xs">✕</span>
              </div>
            </div>
          )}

          <button onClick={handleCreate} disabled={saving || !message.trim()}
            className="btn-accent disabled:opacity-50">
            {saving ? "Publishing..." : "Publish Announcement"}
          </button>
        </div>
      )}

      {announcements.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">📢</p>
          <p className="text-[var(--fg)] font-semibold mb-2">No announcements</p>
          <p className="text-[var(--muted)] text-sm">Create an announcement to show a banner on the client portal dashboard.</p>
        </div>
      ) : (
        <div className="flex flex-col max-w-2xl">
          {announcements.map((a) => (
            <div key={a.id} className="border-t border-[var(--line)]">
              <div className="flex items-center justify-between py-5">
                <div className="min-w-0 flex-1 mr-4">
                  <div className="flex items-center gap-3 mb-1">
                    <p className="text-sm font-medium">{a.message}</p>
                    <span className={`text-[8px] font-mono uppercase px-2 py-0.5 rounded ${a.type === "warning" ? "bg-amber-500/10 text-amber-400" : a.type === "success" ? "bg-green-500/10 text-green-400" : "bg-[var(--accent)]/10 text-[var(--accent)]"}`}>
                      {a.type}
                    </span>
                    {!a.active && (
                      <span className="text-[8px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-alt)] text-[var(--muted)]">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="ui-label text-[var(--muted)]">
                      {new Date(a.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                    </span>
                    {a.expires_at && (
                      <span className="ui-label text-[var(--muted)]">
                        Expires {new Date(a.expires_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => startEdit(a)}
                    className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">Edit</button>
                  <button onClick={() => handleDelete(a.id)} disabled={deletingId === a.id}
                    className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors disabled:opacity-50">
                    {deletingId === a.id ? "..." : "Delete"}
                  </button>
                  <button
                    onClick={() => handleToggle(a.id, a.active)}
                    disabled={togglingId === a.id}
                    className="relative flex-shrink-0 disabled:opacity-50"
                    style={{ width: 44, height: 24 }}
                  >
                    <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ background: a.active ? "#7c3aed" : "var(--line)" }} />
                    <span className="absolute top-[2px] w-5 h-5 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200" style={{ left: a.active ? 22 : 2 }} />
                  </button>
                </div>
              </div>
              {/* Inline edit form */}
              {editingId === a.id && (
                <div className="pb-5 pl-0">
                  <div className="p-5 rounded-xl bg-[var(--bg-alt)]/30 border border-[var(--line)]">
                    <div className="mb-3">
                      <textarea value={editMessage} onChange={(e) => setEditMessage(e.target.value)} rows={2}
                        className="glass-input w-full resize-none" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <select value={editType} onChange={(e) => setEditType(e.target.value)} className="glass-select w-full">
                        <option value="info">ℹ️ Info</option>
                        <option value="warning">⚠️ Warning</option>
                        <option value="success">✅ Success</option>
                      </select>
                      <input type="date" value={editExpires} onChange={(e) => setEditExpires(e.target.value)}
                        className="glass-input w-full" placeholder="Expires" />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={handleEditSave} disabled={editSaving || !editMessage.trim()}
                        className="btn-accent disabled:opacity-50 text-xs px-4 py-2">
                        {editSaving ? "Saving..." : "Save"}
                      </button>
                      <button onClick={() => setEditingId(null)}
                        className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-4 py-2 transition-colors">Cancel</button>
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
