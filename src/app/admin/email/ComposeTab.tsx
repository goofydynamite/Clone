"use client";

import { useState } from "react";
import Link from "next/link";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

const AUTO_FILLED_VARS = new Set(["name", "client_name", "email"]);

type Client = { id: string; full_name: string | null; email: string };
type Template = {
  id: string;
  slug: string;
  name: string;
  subject: string;
  body_html: string;
  variables: string[];
};

function parseCSV(text: string): string[] {
  const emails: string[] = [];
  const lines = text.split(/[\r\n]+/).filter(Boolean);
  for (const line of lines) {
    // Handle CSV with headers or plain email list
    const parts = line.split(",").map((s) => s.trim().replace(/^["']|["']$/g, ""));
    for (const part of parts) {
      if (part.includes("@") && part.includes(".")) {
        emails.push(part.toLowerCase());
      }
    }
  }
  return [...new Set(emails)]; // deduplicate
}

export default function ComposeTab({ clients, templates }: { clients: Client[]; templates: Template[] }) {
  const [selected, setSelected] = useState<Client[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [showCta, setShowCta] = useState(false);
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [externalEmails, setExternalEmails] = useState<string[]>([]);
  const [manualEmail, setManualEmail] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  const usingTemplate = selectedTemplateId !== "";
  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId) || null;

  const toggleClient = (c: Client) => {
    setSelected((prev) => (prev.some((s) => s.id === c.id) ? prev.filter((s) => s.id !== c.id) : [...prev, c]));
  };

  const selectAll = () => {
    setSelected(selected.length === clients.length ? [] : [...clients]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const emails = parseCSV(text);
      setExternalEmails((prev) => [...new Set([...prev, ...emails])]);
    };
    reader.readAsText(file);
    e.target.value = ""; // reset input
  };

  const addManualEmail = () => {
    const email = manualEmail.trim().toLowerCase();
    if (email && email.includes("@") && email.includes(".")) {
      setExternalEmails((prev) => (prev.includes(email) ? prev : [...prev, email]));
      setManualEmail("");
    }
  };

  const removeExternalEmail = (email: string) => {
    setExternalEmails((prev) => prev.filter((e) => e !== email));
  };

  const allRecipients = [
    ...selected.map((c) => ({ id: c.id, email: c.email, name: c.full_name || c.email })),
    ...externalEmails.map((e) => ({ id: null, email: e, name: e })),
  ];
  const totalRecipients = allRecipients.length;

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    setPreviewHtml(null);
    if (!id) {
      setSubject("");
      setBody("");
      return;
    }
    const t = templates.find((tpl) => tpl.id === id);
    if (t) {
      setSubject(t.subject);
      setBody(t.body_html);
      setShowCta(false);
    }
  };

  const handlePreview = async () => {
    if (!subject.trim() || !body.trim()) return;
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/email/preview-compose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          body,
          cta_label: showCta ? ctaLabel : undefined,
          cta_url: showCta ? ctaUrl : undefined,
          raw_html: usingTemplate,
        }),
      });
      const html = await res.text();
      setPreviewHtml(html);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSend = async () => {
    setConfirmOpen(false);
    setSending(true);
    setResult(null);
    const res = await fetch("/api/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: allRecipients,
        subject,
        body,
        cta_label: showCta ? ctaLabel : undefined,
        cta_url: showCta ? ctaUrl : undefined,
        raw_html: usingTemplate,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setResult(data);
      setSubject("");
      setBody("");
      setSelected([]);
      setExternalEmails([]);
      setCtaLabel("");
      setCtaUrl("");
      setShowCta(false);
      setSelectedTemplateId("");
    } else {
      setResult({ sent: 0, failed: selected.length });
    }
    setSending(false);
  };

  return (
    <div className="max-w-3xl">
      {/* Template picker */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="eyebrow">Use Template</label>
          <Link
            href="/admin/settings/templates"
            className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
          >
            Manage templates →
          </Link>
        </div>
        <select
          value={selectedTemplateId}
          onChange={(e) => handleTemplateChange(e.target.value)}
          className="glass-select w-full"
        >
          <option value="">— Custom message (write your own) —</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {usingTemplate && selectedTemplate && (() => {
          const autoVars = selectedTemplate.variables.filter((v) => AUTO_FILLED_VARS.has(v));
          const manualVars = selectedTemplate.variables.filter((v) => !AUTO_FILLED_VARS.has(v));
          return (
            <div className="mt-2 space-y-1">
              {autoVars.length > 0 && (
                <p className="text-[9px] font-mono text-[var(--muted)]">
                  Auto-filled per recipient: {autoVars.map((v) => `{{${v}}}`).join(", ")}
                </p>
              )}
              {manualVars.length > 0 && (
                <p className="text-[9px] font-mono text-amber-400">
                  Not auto-filled — edit these directly in the body below before sending, or every recipient gets
                  the literal placeholder text: {manualVars.map((v) => `{{${v}}}`).join(", ")}
                </p>
              )}
            </div>
          );
        })()}
      </div>

      {/* Client selector */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <label className="eyebrow">Recipients</label>
          <button
            onClick={selectAll}
            className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
          >
            {selected.length === clients.length ? "Deselect All" : "Select All"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 p-4 rounded-xl border border-[var(--line)] bg-[var(--bg-alt)]/20 max-h-[200px] overflow-y-auto portal-scroll">
          {clients.map((c) => {
            const isSelected = selected.some((s) => s.id === c.id);
            return (
              <button
                key={c.id}
                onClick={() => toggleClient(c)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                  isSelected
                    ? "bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--fg)]"
                    : "border border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/30"
                }`}
              >
                {c.full_name || c.email}
              </button>
            );
          })}
          {clients.length === 0 && <p className="text-sm text-[var(--muted)]">No clients found</p>}
        </div>
        {selected.length > 0 && (
          <p className="text-[10px] font-mono text-[var(--muted)] mt-2">
            {selected.length} recipient{selected.length > 1 ? "s" : ""} selected
          </p>
        )}
      </div>

      {/* External emails (CSV upload or manual) */}
      <div className="mb-6">
        <label className="eyebrow block mb-3">External Recipients</label>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 flex items-center gap-2">
            <input
              type="email"
              value={manualEmail}
              onChange={(e) => setManualEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addManualEmail();
                }
              }}
              placeholder="Add email address"
              className="glass-input flex-1"
            />
            <button
              onClick={addManualEmail}
              disabled={!manualEmail.trim()}
              className="btn-accent disabled:opacity-50 text-xs px-4 py-2.5"
            >
              Add
            </button>
          </div>
          <label className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors cursor-pointer px-4 py-2.5 border border-[var(--line)] rounded-lg hover:border-[var(--accent)]/30">
            Upload CSV
            <input type="file" accept=".csv,.txt,.xlsx" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
        {externalEmails.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-[var(--line)] bg-[var(--bg-alt)]/20">
            {externalEmails.map((email) => (
              <span
                key={email}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-xs"
              >
                {email}
                <button onClick={() => removeExternalEmail(email)} className="text-[var(--muted)] hover:text-red-400 ml-1">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <p className="text-[9px] font-mono text-[var(--muted)] mt-2">
          Upload a CSV/TXT file with email addresses (one per line or comma-separated). Duplicates are removed automatically.
        </p>
      </div>

      {/* Total recipients */}
      {totalRecipients > 0 && (
        <div className="mb-6 p-3 rounded-xl bg-[var(--accent)]/5 border border-[var(--accent)]/15">
          <p className="text-xs font-mono text-[var(--accent)]">
            {totalRecipients} total recipient{totalRecipients > 1 ? "s" : ""}: {selected.length} client
            {selected.length !== 1 ? "s" : ""} + {externalEmails.length} external
          </p>
        </div>
      )}

      {/* Subject */}
      <div className="mb-5">
        <label className="eyebrow block mb-2">Subject</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject line"
          className="glass-input w-full"
        />
      </div>

      {/* Body */}
      <div className="mb-5">
        <label className="eyebrow block mb-2">{usingTemplate ? "HTML Body (from template)" : "Message"}</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={usingTemplate ? 16 : 10}
          placeholder={
            usingTemplate
              ? undefined
              : "Write your message here. Each paragraph will be styled automatically in the premium template."
          }
          className={`glass-input w-full resize-none leading-relaxed ${usingTemplate ? "font-mono text-xs" : ""}`}
        />
      </div>

      {/* CTA Button (optional) — only meaningful for the plain-text composer;
          a template's own body_html already carries its own button/links. */}
      {!usingTemplate && (
        <div className="mb-6">
          <button
            onClick={() => setShowCta(!showCta)}
            className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
          >
            {showCta ? "− Remove CTA Button" : "+ Add CTA Button"}
          </button>
          {showCta && (
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <label className="eyebrow block mb-2">Button Label</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. View in Portal →"
                  className="glass-input w-full"
                />
              </div>
              <div>
                <label className="eyebrow block mb-2">Button URL</label>
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="https://elifstudio.in/..."
                  className="glass-input w-full"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className={`p-4 rounded-xl mb-6 ${result.failed > 0 ? "bg-red-500/10 border border-red-500/20" : "bg-green-500/10 border border-green-500/20"}`}>
          <p className={`text-sm ${result.failed > 0 ? "text-red-400" : "text-green-400"}`}>
            {result.sent > 0 && `${result.sent} email${result.sent > 1 ? "s" : ""} sent successfully.`}
            {result.failed > 0 && ` ${result.failed} failed.`}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setConfirmOpen(true)}
          disabled={sending || totalRecipients === 0 || !subject.trim() || !body.trim()}
          className="btn-accent disabled:opacity-50"
        >
          {sending ? "Sending..." : totalRecipients > 1 ? `Broadcast to ${totalRecipients} Recipients` : "Send Email"}
        </button>
        <button
          onClick={handlePreview}
          disabled={previewLoading || !subject.trim() || !body.trim()}
          className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors px-5 py-3 disabled:opacity-50"
        >
          {previewLoading ? "Loading..." : "Preview"}
        </button>
      </div>

      {/* Preview modal */}
      {previewHtml && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setPreviewHtml(null)}>
          <div
            className="w-full max-w-[640px] max-h-[80vh] overflow-auto rounded-2xl border border-[var(--line)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--line)] bg-[var(--bg)]">
              <p className="text-xs font-mono text-[var(--muted)]">Email Preview</p>
              <button onClick={() => setPreviewHtml(null)} className="text-[var(--muted)] hover:text-[var(--fg)]">
                ✕
              </button>
            </div>
            <iframe srcDoc={previewHtml} className="w-full h-[600px] border-0" title="Email Preview" />
          </div>
        </div>
      )}

      {/* Confirm modal */}
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleSend}
        variant="simple"
        title={`Send to ${totalRecipients} recipient${totalRecipients > 1 ? "s" : ""}?`}
        description={`Subject: "${subject}". This will send the email immediately.`}
        confirmText="Send"
      />
    </div>
  );
}
