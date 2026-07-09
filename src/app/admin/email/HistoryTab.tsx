"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

type EmailEntry = {
  id: string;
  to_email: string;
  subject: string;
  body: string | null;
  status: string;
  created_at: string;
};

export default function HistoryTab() {
  const [emails, setEmails] = useState<EmailEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setLoading(true);
    const fetchEmails = async () => {
      const res = await fetch(`/api/email/history?page=${page}`);
      const data = await res.json();
      setEmails(data.emails || []);
      setTotal(data.total || 0);
      setLoading(false);
    };
    fetchEmails();
  }, [page]);

  const totalPages = Math.ceil(total / 20);

  if (loading) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-[var(--muted)]">Loading...</p>
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-4xl mb-4">📧</p>
        <p className="text-[var(--fg)] font-semibold mb-2">No emails sent yet</p>
        <p className="text-[var(--muted)] text-sm">Custom and broadcast emails will appear here after you send them.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col">
        {emails.map((e, i) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.03, ease: "easeOut" }}
            className="border-t border-[var(--line)]"
          >
            <div
              className="flex items-center justify-between py-4 cursor-pointer"
              onClick={() => setExpandedId(expandedId === e.id ? null : e.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-sm font-medium truncate">{e.subject}</span>
                  <span
                    className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded ${
                      e.status === "sent" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {e.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="ui-label text-[var(--muted)]">{e.to_email}</span>
                  <span className="ui-label text-[var(--muted)]">
                    {new Date(e.created_at).toLocaleString("en-IN", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
              <span className="text-[var(--muted)] text-sm ml-4">{expandedId === e.id ? "▲" : "▼"}</span>
            </div>
            {expandedId === e.id && e.body && (
              <div className="pb-4">
                <div className="p-4 rounded-xl bg-[var(--bg-alt)]/30 border border-[var(--line)]">
                  <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">{e.body}</p>
                </div>
              </div>
            )}
          </motion.div>
        ))}
        <div className="border-t border-[var(--line)]" />
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-30 px-3 py-2"
          >
            ← Prev
          </button>
          <span className="text-[10px] font-mono text-[var(--muted)]">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-30 px-3 py-2"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
