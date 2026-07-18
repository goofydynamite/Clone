"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { fillSampleVars } from "@/lib/emailSampleVars";

type Template = {
  id: string;
  slug: string;
  name: string;
  subject: string;
  body_html: string;
  variables: string[];
  is_active: boolean;
  updated_at: string;
};

export default function TemplateEditor({ templates }: { templates: Template[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [testState, setTestState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [testError, setTestError] = useState<string | null>(null);
  const router = useRouter();

  const openEdit = (t: Template) => {
    setEditingId(t.id);
    setSubject(t.subject);
    setBodyHtml(t.body_html);
    setPreviewHtml(null);
    setTestState("idle");
    setTestError(null);
  };

  const handleSave = async () => {
    if (!editingId) return;
    setSaving(true);
    await fetch("/api/email-templates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingId, subject, body_html: bodyHtml }),
    });
    setSaving(false);
    setEditingId(null);
    router.refresh();
  };

  const handleSendTest = async () => {
    setTestState("sending");
    setTestError(null);
    try {
      const res = await fetch("/api/email-templates/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, body_html: bodyHtml }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTestState("error");
        setTestError(data.error || "Failed to send test email.");
        return;
      }
      setTestState("sent");
      setTimeout(() => setTestState("idle"), 4000);
    } catch {
      setTestState("error");
      setTestError("Network error while sending test email.");
    }
  };

  const handleToggle = async (id: string, active: boolean) => {
    await fetch("/api/email-templates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_active: !active }),
    });
    router.refresh();
  };

  const editing = templates.find((t) => t.id === editingId);

  return (
    <>
      {editingId && editing ? (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="font-semibold">{editing.name}</p>
              <p className="ui-label text-[var(--muted)] mt-1">
                Variables: {editing.variables.map((v) => `{{${v}}}`).join(", ")}
              </p>
            </div>
            <button onClick={() => setEditingId(null)} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
              Cancel
            </button>
          </div>

          <div className="flex flex-col gap-4 mb-6">
            <div>
              <label className="eyebrow block mb-2">Subject Line</label>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)}
                className="glass-input w-full" />
            </div>
            <div>
              <label className="eyebrow block mb-2">HTML Body</label>
              <textarea value={bodyHtml} onChange={(e) => setBodyHtml(e.target.value)} rows={16}
                className="glass-input w-full resize-none font-mono text-xs leading-relaxed" />
            </div>
          </div>

          <div className="flex items-center gap-3 mb-6">
            <button onClick={handleSave} disabled={saving}
              className="btn-accent disabled:opacity-50">
              {saving ? "Saving..." : "Save Template"}
            </button>
            <button onClick={() => setPreviewHtml(previewHtml ? null : fillSampleVars(bodyHtml))}
              className="btn-glass">
              {previewHtml ? "Hide Preview" : "Preview"}
            </button>
            <button onClick={handleSendTest} disabled={testState === "sending"}
              className="btn-glass disabled:opacity-50">
              {testState === "sending" ? "Sending..." : testState === "sent" ? "Sent ✓" : "Send Test Email"}
            </button>
            {testState === "error" && testError && (
              <span className="ui-label text-red-400">{testError}</span>
            )}
          </div>

          {previewHtml && (
            <div className="border border-[var(--line)] rounded-xl overflow-hidden">
              <div className="px-4 py-2 border-b border-[var(--line)] flex items-center justify-between">
                <p className="eyebrow">Preview (as seen in email client)</p>
                <p className="eyebrow">Subject: {fillSampleVars(subject)}</p>
              </div>
              <div className="bg-[var(--bg-alt)] p-6" data-theme="light">
                <iframe
                  srcDoc={previewHtml}
                  sandbox=""
                  className="w-full border-0 min-h-[500px] rounded"
                  title="Email preview"
                  style={{ background: "#ffffff" }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col">
          {templates.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-5 border-t border-[var(--line)]">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-semibold">{t.name}</span>
                  {!t.is_active && (
                    <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">Disabled</span>
                  )}
                </div>
                <p className="ui-label text-[var(--muted)]">
                  {t.slug} · {t.variables.length} variables · Updated {new Date(t.updated_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => openEdit(t)}
                  className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">
                  Edit
                </button>
                <button onClick={() => handleToggle(t.id, t.is_active)}
                  className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
                  {t.is_active ? "Disable" : "Enable"}
                </button>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <p className="text-[var(--muted)] text-sm py-8 text-center">
              No email templates found. Run the SQL migration to seed defaults.
            </p>
          )}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}
    </>
  );
}
