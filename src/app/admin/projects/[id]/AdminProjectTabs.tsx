"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import { createClient } from "@/lib/supabase/client";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";
import ProjectFinancials from "./ProjectFinancials";

type Project = {
  id: string;
  title: string;
  client_id: string | null;
  status: string;
  description: string | null;
  notes: string | null;
};

type Deliverable = {
  id: string; title: string; description: string | null;
  file_url: string | null; status: string; feedback: string | null; created_at: string;
};

type ChangeRequest = {
  id: string; description: string; priority: string; status: string;
  attachment_url: string | null; admin_notes: string | null; created_at: string;
  profiles: { full_name: string | null } | null;
};

type Message = {
  id: string; body: string; sender_id: string;
  attachment_url: string | null; attachment_name: string | null; created_at: string;
  read?: boolean; read_at?: string | null;
  profiles: { full_name: string; role: string } | null;
  _status?: "sending" | "sent" | "failed";
};

type Brief = {
  business_name: string | null; industry: string | null; target_audience: string | null;
  competitors: string | null; goals: string | null; brand_keywords: string | null;
  content_ready: boolean; additional_notes: string | null; submitted_at: string | null;
} | null;

type Client = { id: string; full_name: string | null };

const statuses = ["kickoff", "research", "design", "development", "review", "launched"];
const tabs = [
  { key: "overview", label: "Overview" },
  { key: "deliverables", label: "Deliverables" },
  { key: "changes", label: "Changes" },
  { key: "messages", label: "Messages" },
  { key: "brief", label: "Brief" },
  { key: "financials", label: "Financials" },
];

type Props = {
  project: Project;
  deliverables: Deliverable[];
  changeRequests: ChangeRequest[];
  messages: Message[];
  brief: Brief;
  clients: Client[];
};

export default function AdminProjectTabs({ project, deliverables, changeRequests, messages: initialMessages, brief, clients }: Props) {
  const [activeTab, setActiveTab] = useState("overview");
  const [messages, setMessages] = useState(initialMessages);
  const router = useRouter();

  // Realtime subscription for new messages
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`admin-messages:${project.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `project_id=eq.${project.id}`,
      }, (payload) => {
        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((m) => m.id === (payload.new as { id: string }).id)) return prev;
          return [...prev, payload.new as typeof prev[number]];
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [project.id]);

  // Mark messages as read when viewing the messages tab
  useEffect(() => {
    if (activeTab !== "messages") return;
    const hasUnread = messages.some((m) => m.profiles?.role !== "admin" && !m.read);
    if (!hasUnread) return;
    fetch("/api/messages/read", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: project.id }),
    }).catch(() => {});
  }, [activeTab, messages, project.id]);

  return (
    <>
      <div className="flex gap-1 border-b border-[var(--line)] mb-8">
        {tabs.map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-3 text-sm transition-colors relative ${activeTab === tab.key ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}>
            {tab.label}
            {activeTab === tab.key && <span className="absolute bottom-0 left-0 right-0 h-px bg-[var(--accent)]" />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {activeTab === "overview" && <OverviewTab project={project} clients={clients} router={router} />}
          {activeTab === "deliverables" && <DeliverablesTab deliverables={deliverables} projectId={project.id} router={router} />}
          {activeTab === "changes" && <ChangesTab changeRequests={changeRequests} router={router} />}
          {activeTab === "messages" && <MessagesTab messages={messages} setMessages={setMessages} projectId={project.id} />}
          {activeTab === "brief" && <BriefTab brief={brief} />}
          {activeTab === "financials" && <ProjectFinancials projectId={project.id} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function OverviewTab({ project, clients, router }: { project: Project; clients: Client[]; router: ReturnType<typeof useRouter> }) {
  const [title, setTitle] = useState(project.title);
  const [clientId, setClientId] = useState(project.client_id || "");
  const [status, setStatus] = useState(project.status);
  const [description, setDescription] = useState(project.description || "");
  const [notes, setNotes] = useState(project.notes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  const handleSave = async () => {
    setSaving(true); setError("");
    const supabase = createClient();

    // If status changed, use the API route to trigger notifications
    const statusChanged = status !== project.status;
    if (statusChanged) {
      const statusRes = await fetch(`/api/projects/${project.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!statusRes.ok) {
        const data = await statusRes.json();
        setError(data.error || "Failed to update status");
        setSaving(false);
        return;
      }
    }

    // Update other fields (excluding status if already updated via API)
    const updatePayload: Record<string, unknown> = {
      title, client_id: clientId || null, description, notes, updated_at: new Date().toISOString(),
    };
    if (!statusChanged) {
      updatePayload.status = status;
    }

    const { error: err } = await supabase.from("projects").update(updatePayload).eq("id", project.id);
    if (err) { setError(err.message); setSaving(false); return; }
    setSaving(false);
    router.refresh();
  };

  const handleDelete = async () => {
    setDeletingProject(true);
    const supabase = createClient();
    await supabase.from("projects").delete().eq("id", project.id);
    setDeletingProject(false);
    setDeleteConfirmOpen(false);
    router.push("/admin/projects");
  };

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <div>
        <label htmlFor="title" className="eyebrow block mb-2">Title</label>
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
      <div>
        <label htmlFor="desc" className="eyebrow block mb-2">Description</label>
        <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
          className="glass-input w-full resize-none" />
      </div>
      <div>
        <label htmlFor="notes" className="eyebrow block mb-2">Internal Notes (not visible to client)</label>
        <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
          className="glass-input w-full resize-none" />
      </div>
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <div className="flex gap-3">
        <button onClick={handleSave} disabled={saving}
          className="btn-accent disabled:opacity-50">
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button onClick={() => setDeleteConfirmOpen(true)} className="ui-label text-red-400 hover:text-red-300 px-6 py-3 transition-colors">
          Delete Project
        </button>
      </div>
      <ConfirmModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDelete}
        variant="simple"
        title="Delete this project"
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deletingProject}
      />
    </div>
  );
}

function DeliverablesTab({ deliverables, projectId, router }: { deliverables: Deliverable[]; projectId: string; router: ReturnType<typeof useRouter> }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deletingDeliverable, setDeletingDeliverable] = useState(false);

  const handleAdd = async () => {
    if (!title.trim()) return;
    setSaving(true);
    await fetch("/api/deliverables", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, title, description, file_url: fileUrl || null }),
    });
    setTitle(""); setDescription(""); setFileUrl(""); setShowForm(false); setSaving(false);
    router.refresh();
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeletingDeliverable(true);
    await fetch("/api/deliverables", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: deleteTarget.id }) });
    setDeletingDeliverable(false);
    setDeleteTarget(null);
    router.refresh();
  };

  const handleStatusChange = async (id: string, status: string) => {
    await fetch("/api/deliverables", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    router.refresh();
  };

  return (
    <>
      <button onClick={() => setShowForm(!showForm)}
        className="btn-accent mb-6">
        {showForm ? "Cancel" : "+ Add Deliverable"}
      </button>

      {showForm && (
        <div className="glass-card p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="del-title" className="eyebrow block mb-2">Title</label>
              <input id="del-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Homepage Mockup v2"
                className="glass-input w-full" />
            </div>
            <div>
              <label htmlFor="del-url" className="eyebrow block mb-2">File URL (optional)</label>
              <input id="del-url" type="url" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://..."
                className="glass-input w-full" />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="del-desc" className="eyebrow block mb-2">Description (optional)</label>
              <textarea id="del-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
                className="glass-input w-full resize-none" />
            </div>
          </div>
          <button onClick={handleAdd} disabled={saving}
            className="btn-accent disabled:opacity-50">
            {saving ? "Adding..." : "Add Deliverable"}
          </button>
        </div>
      )}

      {deliverables.length === 0 ? (
        <EmptyState icon="📦" title="No deliverables" description="Add deliverables for the client to review." />
      ) : (
        <div className="flex flex-col">
          {deliverables.map((d) => (
            <div key={d.id} className="py-5 border-t border-[var(--line)]">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{d.title}</span>
                  <StatusBadge status={d.status} />
                </div>
                <div className="flex items-center gap-2">
                  <select value={d.status} onChange={(e) => handleStatusChange(d.id, e.target.value)}
                    className="text-xs border border-[var(--line)] bg-[var(--bg-alt)] px-2 py-1 rounded text-[var(--fg)] focus:outline-none">
                    {["pending", "in_progress", "review", "approved", "rejected"].map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                  <button onClick={() => handleDelete(d.id, d.title)} className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors">✕</button>
                </div>
              </div>
              {d.description && <p className="text-sm text-[var(--muted)] mb-2">{d.description}</p>}
              {d.file_url && <a href={d.file_url} target="_blank" rel="noreferrer" className="ui-label text-[var(--accent)]">View File →</a>}
              {d.feedback && (
                <div className="mt-3 p-3 bg-[var(--bg-alt)] rounded-lg border border-[var(--line)]">
                  <p className="eyebrow mb-1">Client Feedback</p>
                  <p className="text-sm text-[var(--muted)]">{d.feedback}</p>
                </div>
              )}
            </div>
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete ${deleteTarget?.name || "deliverable"}`}
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deletingDeliverable}
      />
    </>
  );
}

function ChangesTab({ changeRequests, router }: { changeRequests: ChangeRequest[]; router: ReturnType<typeof useRouter> }) {
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState("");

  const handleRespond = async (id: string, status: string) => {
    await fetch("/api/change-requests", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, admin_notes: adminNotes }),
    });
    setRespondingId(null); setAdminNotes("");
    router.refresh();
  };

  if (changeRequests.length === 0) {
    return <EmptyState icon="✏️" title="No change requests" description="Change requests from clients will appear here." />;
  }

  return (
    <div className="flex flex-col">
      {changeRequests.map((cr) => (
        <div key={cr.id} className="py-5 border-t border-[var(--line)]">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-3">
              <StatusBadge status={cr.status} />
              <span className="ui-label text-[var(--muted)]">{cr.priority} priority</span>
              <span className="ui-label text-[var(--muted)]">by {cr.profiles?.full_name || "Client"}</span>
            </div>
            <span className="ui-label text-[var(--muted)]">{new Date(cr.created_at).toLocaleDateString()}</span>
          </div>
          <p className="text-sm leading-relaxed mb-3">{cr.description}</p>
          {cr.attachment_url && <a href={cr.attachment_url} target="_blank" rel="noreferrer" className="ui-label text-[var(--accent)] mb-3 inline-block">View Attachment</a>}
          {cr.admin_notes && (
            <div className="p-3 bg-[var(--bg-alt)] rounded-lg border border-[var(--line)] mb-3">
              <p className="eyebrow mb-1">Your Response</p>
              <p className="text-sm text-[var(--muted)]">{cr.admin_notes}</p>
            </div>
          )}

          {cr.status === "requested" && (
            respondingId === cr.id ? (
              <div className="mt-3">
                <textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} rows={2} placeholder="Add a note (optional)..."
                  className="glass-input w-full resize-none mb-3" />
                <div className="flex gap-2">
                  <button onClick={() => handleRespond(cr.id, "approved")} className="ui-label border border-green-500/30 text-green-400 px-4 py-2 rounded-lg hover:bg-green-500/10 transition-colors">Approve</button>
                  <button onClick={() => handleRespond(cr.id, "rejected")} className="ui-label border border-red-500/30 text-red-400 px-4 py-2 rounded-lg hover:bg-red-500/10 transition-colors">Reject</button>
                  <button onClick={() => handleRespond(cr.id, "billed")} className="ui-label border border-orange-500/30 text-orange-400 px-4 py-2 rounded-lg hover:bg-orange-500/10 transition-colors">Bill Extra</button>
                  <button onClick={() => setRespondingId(null)} className="ui-label text-[var(--muted)] px-4 py-2">Cancel</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setRespondingId(cr.id)} className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">
                Respond →
              </button>
            )
          )}
        </div>
      ))}
      <div className="border-t border-[var(--line)]" />
    </div>
  );
}

function MessagesTab({ messages, setMessages, projectId }: { messages: Message[]; setMessages: (fn: (prev: Message[]) => Message[]) => void; projectId: string }) {
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!newMsg.trim() || sending) return;
    setSending(true);

    const tempId = crypto.randomUUID();
    const optimisticMsg: Message = {
      id: tempId,
      body: newMsg.trim(),
      sender_id: "_optimistic_admin",
      attachment_url: null,
      attachment_name: null,
      created_at: new Date().toISOString(),
      profiles: { full_name: "You", role: "admin" },
      _status: "sending",
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    const savedText = newMsg.trim();
    setNewMsg("");

    const res = await fetch("/api/messages", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, body: savedText }),
    });
    const data = await res.json();
    if (data.message) {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...data.message, _status: "sent" as const } : m));
    } else {
      setMessages((prev) => prev.map((m) => m.id === tempId ? { ...m, _status: "failed" as const } : m));
    }
    setSending(false);
  };

  const handleRetry = async (failedMsg: Message) => {
    setMessages((prev) => prev.map((m) => m.id === failedMsg.id ? { ...m, _status: "sending" as const } : m));
    const res = await fetch("/api/messages", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, body: failedMsg.body }),
    });
    const data = await res.json();
    if (data.message) {
      setMessages((prev) => prev.map((m) => m.id === failedMsg.id ? { ...data.message, _status: "sent" as const } : m));
    } else {
      setMessages((prev) => prev.map((m) => m.id === failedMsg.id ? { ...m, _status: "failed" as const } : m));
    }
  };

  return (
    <div>
      {messages.length === 0 ? (
        <EmptyState icon="💬" title="No messages" description="Start a conversation with the client." />
      ) : (
        <div className="flex flex-col gap-4 mb-6 max-h-[500px] overflow-y-auto pr-2 portal-scroll">
          {messages.map((msg) => {
            const isAdmin = msg.profiles?.role === "admin";
            return (
              <div key={msg.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-xl px-4 py-3 ${isAdmin ? "bg-[var(--accent)]/10 border border-[var(--accent)]/20" : "bg-[var(--bg-alt)] border border-[var(--line)]"} ${msg._status === "sending" ? "opacity-60" : ""} ${msg._status === "failed" ? "border-red-500/30" : ""}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                      {msg.profiles?.full_name || "Unknown"}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--muted)]">
                      {new Date(msg.created_at).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed">{msg.body}</p>
                  {msg.attachment_url && <a href={msg.attachment_url} target="_blank" rel="noreferrer" className="ui-label text-[var(--accent)] mt-2 inline-block">{msg.attachment_name || "Attachment"}</a>}
                  {isAdmin && msg._status === "sending" && (
                    <p className="text-[9px] font-mono text-[var(--muted)] mt-1 text-right">Sending...</p>
                  )}
                  {isAdmin && msg._status === "failed" && (
                    <div className="flex items-center justify-end gap-2 mt-1">
                      <p className="text-[9px] font-mono text-red-400">Failed</p>
                      <button onClick={() => handleRetry(msg)} className="text-[9px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors">Retry</button>
                    </div>
                  )}
                  {isAdmin && !msg._status && (
                    <p className="text-[9px] font-mono mt-1 text-right" style={{ color: msg.read_at ? "var(--accent)" : "var(--muted)" }}>
                      {msg.read_at ? "✓✓" : "✓"}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="flex gap-3 items-end">
        <textarea value={newMsg} onChange={(e) => setNewMsg(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          placeholder="Type your message..." rows={2}
          className="glass-input flex-1 resize-none" />
        <button onClick={handleSend} disabled={!newMsg.trim() || sending}
          className="btn-accent disabled:opacity-50 whitespace-nowrap">
          {sending ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}

function BriefTab({ brief }: { brief: Brief }) {
  if (!brief || !brief.submitted_at) {
    return <EmptyState icon="📋" title="No brief submitted" description="The client hasn't submitted their project brief yet." />;
  }

  const fields = [
    { label: "Business Name", value: brief.business_name },
    { label: "Industry", value: brief.industry },
    { label: "Target Audience", value: brief.target_audience },
    { label: "Competitors", value: brief.competitors },
    { label: "Goals", value: brief.goals },
    { label: "Brand Keywords", value: brief.brand_keywords },
    { label: "Content Ready", value: brief.content_ready ? "Yes" : "No" },
    { label: "Additional Notes", value: brief.additional_notes },
  ];

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-6">
        <p className="eyebrow">Project Brief</p>
        <span className="ui-label text-[var(--muted)]">
          Submitted {new Date(brief.submitted_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((f) => f.value ? (
          <div key={f.label}>
            <p className="eyebrow mb-2">{f.label}</p>
            <p className="text-sm leading-relaxed">{f.value}</p>
          </div>
        ) : null)}
      </div>
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="glass-card p-12 text-center">
      <p className="text-4xl mb-4">{icon}</p>
      <p className="text-[var(--fg)] font-semibold mb-2">{title}</p>
      <p className="text-[var(--muted)] text-sm">{description}</p>
    </div>
  );
}
