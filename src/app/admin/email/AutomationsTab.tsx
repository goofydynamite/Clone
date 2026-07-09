"use client";

import { useState } from "react";

type Automation = {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_detail: string | null;
  enabled: boolean;
  last_run_at: string | null;
};

const TRIGGER_LABELS: Record<string, string> = {
  client_created: "When a client is created",
  invoice_sent: "When an invoice is sent",
  payment_received: "When a payment is received",
  status_changed: "When project status changes",
  message_sent: "When admin sends a message",
  contract_sent: "When a contract is sent",
  ticket_reply: "When a ticket reply is added",
  ticket_status_changed: "When ticket status changes",
  deliverable_review: "When deliverable marked for review",
  daily: "Daily cron job",
  weekly_monday: "Weekly — Monday 9 AM IST",
};

export default function AutomationsTab({ automations: initial }: { automations: Automation[] }) {
  const [automations, setAutomations] = useState(initial);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleToggle = async (id: string, currentEnabled: boolean) => {
    setTogglingId(id);
    const res = await fetch("/api/email/automations", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled: !currentEnabled }),
    });
    if (res.ok) {
      setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !currentEnabled } : a)));
    }
    setTogglingId(null);
  };

  // Group by trigger type
  const eventAutomations = automations.filter((a) => a.trigger_type === "event");
  const cronAutomations = automations.filter((a) => a.trigger_type === "cron");

  return (
    <div className="max-w-3xl">
      <p className="text-[var(--muted)] text-sm leading-relaxed mb-8">
        Control which automated emails are sent. Disabling an automation stops it immediately. Event-based automations
        trigger on specific actions. Cron-based automations run on a daily or weekly schedule.
      </p>

      {/* Event-based */}
      <div className="mb-10">
        <p className="eyebrow mb-4">Event-Based Automations</p>
        <div className="flex flex-col">
          {eventAutomations.map((a) => (
            <AutomationRow key={a.id} automation={a} togglingId={togglingId} onToggle={handleToggle} />
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      </div>

      {/* Cron-based */}
      <div>
        <p className="eyebrow mb-4">Scheduled Automations</p>
        <div className="flex flex-col">
          {cronAutomations.map((a) => (
            <AutomationRow key={a.id} automation={a} togglingId={togglingId} onToggle={handleToggle} />
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      </div>
    </div>
  );
}

function AutomationRow({
  automation: a,
  togglingId,
  onToggle,
}: {
  automation: Automation;
  togglingId: string | null;
  onToggle: (id: string, enabled: boolean) => void;
}) {
  const triggerLabel = TRIGGER_LABELS[a.trigger_detail || ""] || a.trigger_detail || a.trigger_type;

  return (
    <div className="flex items-center justify-between py-5 border-t border-[var(--line)]">
      <div className="min-w-0 flex-1 mr-4">
        <div className="flex items-center gap-3 mb-1">
          <span className="font-semibold text-sm">{a.name}</span>
          <span
            className={`text-[8px] font-mono uppercase px-2 py-0.5 rounded ${
              a.trigger_type === "event" ? "bg-blue-500/10 text-blue-400" : "bg-amber-500/10 text-amber-400"
            }`}
          >
            {a.trigger_type}
          </span>
        </div>
        {a.description && <p className="text-[var(--muted)] text-xs leading-relaxed mb-1">{a.description}</p>}
        <p className="text-[9px] font-mono text-[var(--muted)]">
          {triggerLabel}
          {a.last_run_at &&
            ` · Last: ${new Date(a.last_run_at).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`}
        </p>
      </div>
      <button
        onClick={() => onToggle(a.id, a.enabled)}
        disabled={togglingId === a.id}
        className="relative flex-shrink-0 disabled:opacity-50"
        style={{ width: 44, height: 24 }}
        aria-label={`${a.enabled ? "Disable" : "Enable"} ${a.name}`}
      >
        <span
          className="absolute inset-0 rounded-full transition-colors duration-200"
          style={{ background: a.enabled ? "var(--accent)" : "var(--line)" }}
        />
        <span
          className="absolute top-[2px] w-5 h-5 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200"
          style={{ left: a.enabled ? 22 : 2 }}
        />
      </button>
    </div>
  );
}
