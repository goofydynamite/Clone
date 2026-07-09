"use client";

import { useState } from "react";
import { motion } from "framer-motion";

type Entry = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  profiles: { full_name: string | null; role: string } | null;
};

const actionLabels: Record<string, string> = {
  invoice_created: "Created invoice",
  invoice_updated: "Updated invoice",
  invoice_sent: "Sent invoice",
  invoice_deleted: "Deleted invoice",
  payment_completed: "Payment received",
  payment_captured_webhook: "Payment captured (webhook)",
  payment_failed: "Payment failed",
  deliverable_created: "Added deliverable",
  deliverable_updated: "Updated deliverable",
  deliverable_approved: "Deliverable approved",
  deliverable_rejected: "Deliverable rejected",
  change_request_created: "Change request submitted",
  change_request_approved: "Change request approved",
  change_request_rejected: "Change request rejected",
  change_request_billed: "Change request billed",
  document_uploaded: "Uploaded document",
  credential_created: "Added credential",
  brief_submitted: "Brief submitted",
  client_created: "Created client",
};

export default function ActivityLog({ entries }: { entries: Entry[] }) {
  const [filter, setFilter] = useState("");

  const filtered = filter
    ? entries.filter((e) => e.entity_type === filter)
    : entries;

  const entityTypes = [...new Set(entries.map((e) => e.entity_type))];

  return (
    <>
      {/* Filter */}
      <div className="flex gap-1 overflow-x-auto mb-6">
        <button onClick={() => setFilter("")}
          className={`px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${!filter ? "bg-[var(--bg-alt)] text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}>
          All
        </button>
        {entityTypes.map((t) => (
          <button key={t} onClick={() => setFilter(t)}
            className={`px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${filter === t ? "bg-[var(--bg-alt)] text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}>
            {t.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <div>
        {filtered.length === 0 ? (
          <p className="text-[var(--muted)] text-sm">No activity recorded.</p>
        ) : (
          <div className="flex flex-col">
            {filtered.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i * 0.02, 0.6), ease: "easeOut" }}
                className="flex items-start justify-between py-3 border-t border-[var(--line)]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    {actionLabels[entry.action] || entry.action.replace(/_/g, " ")}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    {entry.profiles?.full_name && (
                      <span className="ui-label text-[var(--muted)]">
                        {entry.profiles.full_name}
                      </span>
                    )}
                    <span className="ui-label text-[var(--muted)]">
                      {entry.entity_type.replace(/_/g, " ")}
                    </span>
                    {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                      <span className="ui-label text-[var(--muted)]">
                        {formatMetadata(entry.metadata)}
                      </span>
                    )}
                  </div>
                </div>
                <span className="ui-label text-[var(--muted)] shrink-0 ml-4">
                  {formatTime(entry.created_at)}
                </span>
              </motion.div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>
    </>
  );
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function formatMetadata(meta: Record<string, unknown>): string {
  const parts: string[] = [];
  if (meta.invoice_number) parts.push(String(meta.invoice_number));
  if (meta.amount) parts.push(`₹${Number(meta.amount).toLocaleString("en-IN")}`);
  if (meta.title) parts.push(String(meta.title));
  if (meta.service_name) parts.push(String(meta.service_name));
  if (meta.name) parts.push(String(meta.name));
  return parts.join(" · ");
}
