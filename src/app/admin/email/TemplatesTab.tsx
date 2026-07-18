"use client";

import { useState } from "react";
import Link from "next/link";
import { Send, Receipt, CreditCard, FolderKanban, MessageSquare, Star, FileSignature, Clock, TicketCheck, Bell, AlertTriangle } from "lucide-react";

const TEMPLATES = [
  { type: "welcome", name: "Welcome Email", desc: "Sent when a new client is created with portal credentials", icon: Send, color: "#7c3aed" },
  { type: "invoice", name: "Invoice Email", desc: "Sent when an invoice is issued to a client", icon: Receipt, color: "#4d67ff" },
  { type: "payment", name: "Payment Confirmed", desc: "Sent when a payment is successfully received", icon: CreditCard, color: "#22c55e" },
  { type: "status", name: "Project Status Update", desc: "Sent when a project moves to a new phase", icon: FolderKanban, color: "#7c3aed" },
  { type: "message", name: "New Message", desc: "Sent when admin sends a message on a project", icon: MessageSquare, color: "#4d67ff" },
  { type: "feedback", name: "Feedback Request", desc: "Sent 24-48 hours after a project is launched", icon: Star, color: "#f59e0b" },
  { type: "contract", name: "Contract Ready", desc: "Sent when a contract is sent for review and signature", icon: FileSignature, color: "#7c3aed" },
  { type: "reminder", name: "Payment Reminder", desc: "Sent 3 days before and 3/7 days after invoice due date", icon: Clock, color: "#f59e0b" },
  { type: "ticket_created", name: "Ticket Created", desc: "Sent to admin when a client creates a support ticket", icon: TicketCheck, color: "#4d67ff" },
  { type: "ticket_reply", name: "Ticket Reply", desc: "Sent to the other party when a ticket reply is added", icon: Bell, color: "#7c3aed" },
  { type: "ticket_status", name: "Ticket Status Update", desc: "Sent to client when their ticket status changes", icon: AlertTriangle, color: "#22c55e" },
];

export default function TemplatesTab() {
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  const handlePreview = async (type: string, name: string) => {
    setLoading(type);
    const res = await fetch(`/api/email/preview?type=${type}`);
    const html = await res.text();
    setPreviewHtml(html);
    setPreviewName(name);
    setLoading(null);
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4 mb-5 p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-alt)]/20">
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          These are the emails the app sends automatically for real events (a new client, an issued invoice, a
          contract, etc.) — this tab is preview-only. To edit their subject/body, or to broadcast one manually
          from Compose, use the template editor.
        </p>
        <Link
          href="/admin/settings/templates"
          className="shrink-0 text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors whitespace-nowrap"
        >
          Edit templates →
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TEMPLATES.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.type} className="glass-card p-5 flex flex-col">
              <div className="flex items-start gap-4 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: `${t.color}15`, border: `1px solid ${t.color}25` }}
                >
                  <Icon size={18} style={{ color: t.color }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm mb-1">{t.name}</p>
                  <p className="text-[var(--muted)] text-xs leading-relaxed">{t.desc}</p>
                </div>
              </div>
              <button
                onClick={() => handlePreview(t.type, t.name)}
                disabled={loading === t.type}
                className="mt-auto ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors text-left disabled:opacity-50"
              >
                {loading === t.type ? "Loading..." : "Preview →"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Preview modal */}
      {previewHtml && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setPreviewHtml(null)}>
          <div
            className="w-full max-w-[640px] max-h-[85vh] overflow-auto rounded-2xl border border-[var(--line)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)] bg-[var(--bg)] sticky top-0 z-10">
              <p className="text-xs font-mono text-[var(--muted)]">{previewName} — Preview</p>
              <button onClick={() => setPreviewHtml(null)} className="text-[var(--muted)] hover:text-[var(--fg)]">
                ✕
              </button>
            </div>
            <iframe srcDoc={previewHtml} className="w-full h-[600px] border-0" title="Email Preview" />
          </div>
        </div>
      )}
    </>
  );
}
