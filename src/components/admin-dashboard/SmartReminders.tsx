"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, FileText, Receipt, MessageSquare, FileSignature, TicketCheck } from "lucide-react";

type Reminder = {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  link: string;
  days_waiting: number;
  urgency: "low" | "medium" | "high";
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  deliverable_review: FileText,
  invoice_unpaid: Receipt,
  message_unanswered: MessageSquare,
  contract_unsigned: FileSignature,
  ticket_unresponded: TicketCheck,
};

const URGENCY_COLORS: Record<string, string> = {
  high: "text-red-400",
  medium: "text-amber-400",
  low: "text-blue-400",
};

const URGENCY_BG: Record<string, string> = {
  high: "bg-red-500/10",
  medium: "bg-amber-500/10",
  low: "bg-blue-500/10",
};

export default function SmartReminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("elif-dismissed-reminders");
        if (stored) return new Set(JSON.parse(stored));
      }
    } catch {
      /* ignore */
    }
    return new Set();
  });

  useEffect(() => {
    fetch("/api/admin/reminders")
      .then((r) => r.json())
      .then((data) => {
        setReminders(data.reminders || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const dismiss = (id: string) => {
    const next = new Set([...dismissed, id]);
    setDismissed(next);
    try {
      localStorage.setItem("elif-dismissed-reminders", JSON.stringify([...next]));
    } catch {
      /* ignore */
    }
  };

  const visible = reminders.filter((r) => !dismissed.has(r.id));

  if (loading || visible.length === 0) return null;

  return (
    <div className="glass-card p-5 border border-amber-500/15 bg-amber-500/[0.02] mb-8">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-amber-500/10">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <p className="text-[14px] font-semibold">Needs Your Attention</p>
          <p className="text-[11px] text-[var(--muted)]">{visible.length} item{visible.length > 1 ? "s" : ""} waiting</p>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {visible.slice(0, 8).map((r) => {
          const Icon = TYPE_ICONS[r.type] || AlertTriangle;
          return (
            <div key={r.id} className="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-[var(--bg-alt)] transition-colors group">
              <div className={`p-1.5 rounded-lg ${URGENCY_BG[r.urgency]}`}>
                <Icon className={`w-4 h-4 ${URGENCY_COLORS[r.urgency]}`} />
              </div>
              <Link href={r.link} className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">{r.title}</p>
                <p className="text-[10px] text-[var(--muted)] truncate">{r.subtitle}</p>
              </Link>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  dismiss(r.id);
                }}
                className="text-[var(--muted)] hover:text-[var(--fg)] text-xs shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
