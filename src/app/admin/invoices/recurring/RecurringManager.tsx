"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

type Schedule = {
  id: string; client_id: string; line_items: { description: string; quantity: number; rate: number }[];
  tax_percent: number; discount: number; frequency: string; next_due_date: string;
  is_active: boolean; auto_send: boolean; last_generated: string | null;
  profiles: { full_name: string | null } | null;
};
type Client = { id: string; full_name: string | null };
type Project = { id: string; title: string; client_id: string | null };

const frequencies = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

export default function RecurringManager({ schedules, clients }: { schedules: Schedule[]; clients: Client[]; projects: Project[] }) {
  const [showForm, setShowForm] = useState(false);
  const [clientId, setClientId] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [nextDue, setNextDue] = useState("");
  const [description, setDescription] = useState("");
  const [rate, setRate] = useState<number>(0);
  const [autoSend, setAutoSend] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deletingSchedule, setDeletingSchedule] = useState(false);
  const [generating, setGenerating] = useState(false);
  const router = useRouter();

  const handleCreate = async () => {
    if (!clientId || !nextDue || !description || !rate) return;
    setSaving(true);
    await fetch("/api/recurring-invoices", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId, frequency, next_due_date: nextDue,
        line_items: [{ description, quantity: 1, rate }],
        auto_send: autoSend,
      }),
    });
    setSaving(false); setShowForm(false);
    setClientId(""); setDescription(""); setRate(0); setNextDue("");
    router.refresh();
  };

  const handleToggle = async (id: string, active: boolean) => {
    await fetch("/api/recurring-invoices", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_active: !active }),
    });
    router.refresh();
  };

  const handleAutoSendToggle = async (id: string, autoSend: boolean) => {
    await fetch("/api/recurring-invoices", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, auto_send: !autoSend }),
    });
    router.refresh();
  };

  const handleDelete = async (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeletingSchedule(true);
    await fetch("/api/recurring-invoices", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deleteTarget.id }),
    });
    setDeletingSchedule(false);
    setDeleteTarget(null);
    router.refresh();
  };

  const handleGenerate = async () => {
    setGenerating(true);
    const res = await fetch("/api/recurring-invoices/generate", { method: "POST" });
    const data = await res.json();
    setGenerating(false);
    alert(data.message || "Done");
    router.refresh();
  };

  return (
    <>
      <div className="flex flex-wrap gap-3 mb-8">
        <button onClick={() => setShowForm(!showForm)}
          className="btn-accent">
          {showForm ? "Cancel" : "+ New Schedule"}
        </button>
        <button onClick={handleGenerate} disabled={generating}
          className="btn-glass disabled:opacity-50">
          {generating ? "Generating..." : "Generate Due Invoices"}
        </button>
      </div>

      {showForm && (
        <div className="glass-card p-6 mb-8">
          <p className="eyebrow mb-4">New Recurring Schedule</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="eyebrow block mb-2">Client</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)}
                className="glass-select w-full">
                <option value="">Select client...</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name || "Unnamed"}</option>)}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-2">Frequency</label>
              <select value={frequency} onChange={(e) => setFrequency(e.target.value)}
                className="glass-select w-full">
                {frequencies.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-2">Description</label>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Monthly SEO Retainer"
                className="glass-input w-full" />
            </div>
            <div>
              <label className="eyebrow block mb-2">Amount (₹)</label>
              <input type="number" value={rate || ""} onChange={(e) => setRate(parseFloat(e.target.value) || 0)} min={0}
                className="glass-input w-full" />
            </div>
            <div>
              <label className="eyebrow block mb-2">Next Due Date</label>
              <input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)}
                className="glass-select w-full" />
            </div>
            <div className="flex items-center gap-3 md:col-span-2">
              <button
                type="button"
                onClick={() => setAutoSend(!autoSend)}
                className="relative flex-shrink-0"
                style={{ width: 44, height: 24 }}
                aria-label="Toggle auto-send"
              >
                <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ background: autoSend ? "#22c55e" : "var(--line)" }} />
                <span className="absolute top-[2px] w-5 h-5 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200" style={{ left: autoSend ? 22 : 2 }} />
              </button>
              <div>
                <p className="text-sm font-medium">Auto-Send</p>
                <p className="text-[11px] text-[var(--muted)]">Automatically generate and email invoices when due</p>
              </div>
            </div>
          </div>
          <button onClick={handleCreate} disabled={saving}
            className="btn-accent disabled:opacity-50">
            {saving ? "Creating..." : "Create Schedule"}
          </button>
        </div>
      )}

      {schedules.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">🔄</p>
          <p className="text-[var(--fg)] font-semibold mb-2">No recurring invoices</p>
          <p className="text-[var(--muted)] text-sm">Set up recurring schedules for retainer clients.</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {schedules.map((s) => {
            const total = (s.line_items || []).reduce((sum, i) => sum + i.quantity * i.rate, 0);
            return (
              <div key={s.id} className="flex items-center justify-between py-5 border-t border-[var(--line)]">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold">{s.profiles?.full_name || "Unknown"}</span>
                    <StatusBadge status={s.is_active ? "active" : "inactive"} />
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] bg-[var(--bg-alt)] px-2 py-0.5 rounded">{s.frequency}</span>
                    {s.auto_send && (
                      <span className="text-[9px] font-mono uppercase tracking-wider text-green-400 bg-green-500/10 px-2 py-0.5 rounded">Auto-Send</span>
                    )}
                  </div>
                  <p className="ui-label text-[var(--muted)]">
                    ₹{total.toLocaleString("en-IN")} · Next: {new Date(s.next_due_date).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                    {s.last_generated && ` · Last: ${new Date(s.last_generated).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleAutoSendToggle(s.id, s.auto_send)}
                    title={s.auto_send ? "Disable auto-send" : "Enable auto-send"}
                    className="relative flex-shrink-0"
                    style={{ width: 36, height: 20 }}
                    aria-label={`${s.auto_send ? "Disable" : "Enable"} auto-send`}
                  >
                    <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ background: s.auto_send ? "#22c55e" : "var(--line)" }} />
                    <span className="absolute top-[2px] w-4 h-4 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200" style={{ left: s.auto_send ? 18 : 2 }} />
                  </button>
                  <button onClick={() => handleToggle(s.id, s.is_active)}
                    className={`ui-label px-3 py-2 rounded-lg transition-colors ${s.is_active ? "text-[var(--muted)] hover:text-yellow-400" : "text-green-400 hover:text-green-300"}`}>
                    {s.is_active ? "Pause" : "Resume"}
                  </button>
                  <button onClick={() => handleDelete(s.id, s.profiles?.full_name || "schedule")} className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors">✕</button>
                </div>
              </div>
            );
          })}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete recurring schedule`}
        description={`The schedule for ${deleteTarget?.name || "this client"} will be permanently removed. This cannot be undone.`}
        confirmText="Delete"
        loading={deletingSchedule}
      />
    </>
  );
}
