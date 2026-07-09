"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GlassCard from "@/components/admin-dashboard/GlassCard";

type Ticket = {
  id: string;
  subject: string;
  description: string | null;
  status: string;
  admin_notes: string | null;
};

type Reply = {
  id: string;
  ticket_id: string;
  body: string;
  sender_id: string;
  created_at: string;
  profiles: { full_name: string | null; role: string } | { full_name: string | null; role: string }[] | null;
};

const STATUSES = ["open", "in_progress", "resolved", "closed"];

export default function TicketThread({ ticket, replies: initialReplies }: { ticket: Ticket; replies: Reply[] }) {
  const router = useRouter();
  const [replies, setReplies] = useState(initialReplies);
  const [status, setStatus] = useState(ticket.status);
  const [adminNotes, setAdminNotes] = useState(ticket.admin_notes || "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [error, setError] = useState("");

  const handleStatusSave = async () => {
    setSavingStatus(true);
    setError("");
    const res = await fetch("/api/tickets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ticket.id, status, admin_notes: adminNotes }),
    });
    setSavingStatus(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to update ticket");
      return;
    }
    router.refresh();
  };

  const handleReply = async () => {
    if (!replyBody.trim() || sendingReply) return;
    setSendingReply(true);
    setError("");
    const res = await fetch("/api/tickets/replies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket_id: ticket.id, body: replyBody.trim() }),
    });
    const data = await res.json();
    setSendingReply(false);
    if (!res.ok) {
      setError(data.error || "Failed to send reply");
      return;
    }
    setReplies((prev) => [...prev, data.reply]);
    setReplyBody("");
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
      <div>
        <GlassCard className="mb-6">
          <p className="eyebrow mb-2">Description</p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
        </GlassCard>

        <div className="flex flex-col gap-4 mb-6">
          {replies.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <p className="text-[var(--muted)] text-sm">No replies yet.</p>
            </div>
          ) : (
            replies.map((r) => {
              const profile = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
              const isAdmin = profile?.role === "admin";
              return (
                <div key={r.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-xl px-4 py-3 ${isAdmin ? "bg-[var(--accent)]/10 border border-[var(--accent)]/20" : "bg-[var(--bg-alt)] border border-[var(--line)]"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                        {profile?.full_name || (isAdmin ? "Admin" : "Client")}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--muted)]">
                        {new Date(r.created_at).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{r.body}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex gap-3 items-end">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleReply(); } }}
            placeholder="Write a reply..."
            rows={2}
            className="glass-input flex-1 resize-none"
          />
          <button onClick={handleReply} disabled={!replyBody.trim() || sendingReply} className="btn-accent disabled:opacity-50 whitespace-nowrap">
            {sendingReply ? "..." : "Reply"}
          </button>
        </div>
      </div>

      <div>
        <GlassCard>
          <p className="eyebrow mb-4">Manage Ticket</p>
          <div className="mb-4">
            <label htmlFor="tk-status" className="eyebrow block mb-2">Status</label>
            <select id="tk-status" value={status} onChange={(e) => setStatus(e.target.value)} className="glass-select w-full">
              {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
          </div>
          <div className="mb-4">
            <label htmlFor="tk-admin-notes" className="eyebrow block mb-2">Internal Notes (not visible to client)</label>
            <textarea
              id="tk-admin-notes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              rows={4}
              className="glass-input w-full resize-none"
            />
          </div>
          {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
          <button onClick={handleStatusSave} disabled={savingStatus} className="btn-accent disabled:opacity-50 w-full">
            {savingStatus ? "Saving..." : "Save Changes"}
          </button>
        </GlassCard>
      </div>
    </div>
  );
}
