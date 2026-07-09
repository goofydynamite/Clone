"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";

type Entry = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
  profiles: { full_name: string | null; role: string } | null;
};

type Props = {
  entries: Entry[];
  totalCount: number;
  currentPage: number;
  perPage: number;
  actionTypes: string[];
  entityTypes: string[];
  filters: {
    action: string;
    entity: string;
    from: string;
    to: string;
    search: string;
  };
};

export default function AuditLogTable({
  entries,
  totalCount,
  currentPage,
  perPage,
  actionTypes,
  entityTypes,
  filters,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const totalPages = Math.ceil(totalCount / perPage);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set("page", "1");
    router.push(`/admin/settings/audit-log?${params.toString()}`);
  };

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`/admin/settings/audit-log?${params.toString()}`);
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatMetadataPreview = (meta: Record<string, unknown> | null): string => {
    if (!meta || Object.keys(meta).length === 0) return "—";
    const parts: string[] = [];
    if (meta.invoice_number) parts.push(String(meta.invoice_number));
    if (meta.amount) parts.push(`₹${Number(meta.amount).toLocaleString("en-IN")}`);
    if (meta.title) parts.push(String(meta.title));
    if (meta.name) parts.push(String(meta.name));
    if (meta.service_name) parts.push(String(meta.service_name));
    return parts.length > 0 ? parts.join(" · ") : `${Object.keys(meta).length} fields`;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
            <input
              type="text"
              defaultValue={filters.search}
              placeholder="Search actions or entities..."
              className="glass-input w-full pl-10"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  updateFilter("search", (e.target as HTMLInputElement).value);
                }
              }}
            />
          </div>

          {/* Action type */}
          <select
            value={filters.action}
            onChange={(e) => updateFilter("action", e.target.value)}
            className="glass-select"
          >
            <option value="">All Actions</option>
            {actionTypes.map((a) => (
              <option key={a} value={a}>
                {a.replace(/_/g, " ")}
              </option>
            ))}
          </select>

          {/* Entity type */}
          <select
            value={filters.entity}
            onChange={(e) => updateFilter("entity", e.target.value)}
            className="glass-select"
          >
            <option value="">All Entities</option>
            {entityTypes.map((e) => (
              <option key={e} value={e}>
                {e.replace(/_/g, " ")}
              </option>
            ))}
          </select>

          {/* Date range */}
          <input
            type="date"
            value={filters.from}
            onChange={(e) => updateFilter("from", e.target.value)}
            className="glass-input"
            placeholder="From"
          />
          <input
            type="date"
            value={filters.to}
            onChange={(e) => updateFilter("to", e.target.value)}
            className="glass-input"
            placeholder="To"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {/* Header */}
        <div
          className="hidden md:grid px-6 py-3 border-b border-[var(--line)]"
          style={{ gridTemplateColumns: "1.2fr 1.2fr 1fr 1fr 1.5fr 40px" }}
        >
          <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">Timestamp</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">User</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">Action</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">Entity</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">Metadata</div>
          <div />
        </div>

        {/* Rows */}
        {entries.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[var(--muted)] text-sm">No audit log entries found.</p>
          </div>
        ) : (
          entries.map((entry) => {
            const isExpanded = expandedId === entry.id;
            return (
              <div key={entry.id} className="border-b border-[var(--line)] last:border-b-0">
                {/* Desktop row */}
                <div
                  className="hidden md:grid items-center px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors cursor-pointer"
                  style={{ gridTemplateColumns: "1.2fr 1.2fr 1fr 1fr 1.5fr 40px" }}
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                >
                  <div className="text-[12px] font-mono text-[var(--muted)]">
                    {formatTime(entry.created_at)}
                  </div>
                  <div className="text-[13px] text-[var(--fg)]">
                    {entry.profiles?.full_name || "System"}
                  </div>
                  <div>
                    <span className="text-[11px] font-mono px-2 py-1 rounded-md bg-[var(--bg-alt)] text-[var(--fg)]">
                      {entry.action.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="text-[12px] text-[var(--muted)]">
                    {entry.entity_type.replace(/_/g, " ")}
                  </div>
                  <div className="text-[12px] text-[var(--muted)] truncate">
                    {formatMetadataPreview(entry.metadata)}
                  </div>
                  <div className="flex justify-end">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--muted)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
                    )}
                  </div>
                </div>

                {/* Mobile row */}
                <div
                  className="md:hidden px-6 py-4 hover:bg-[var(--bg-alt)] transition-colors cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-mono px-2 py-1 rounded-md bg-[var(--bg-alt)] text-[var(--fg)]">
                      {entry.action.replace(/_/g, " ")}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--muted)]">
                      {formatTime(entry.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[12px] text-[var(--fg)]">{entry.profiles?.full_name || "System"}</span>
                    <span className="text-[10px] text-[var(--muted)]">·</span>
                    <span className="text-[12px] text-[var(--muted)]">{entry.entity_type.replace(/_/g, " ")}</span>
                  </div>
                </div>

                {/* Expanded metadata */}
                {isExpanded && entry.metadata && Object.keys(entry.metadata).length > 0 && (
                  <div className="px-6 pb-4">
                    <div className="p-4 rounded-xl bg-[var(--bg-alt)] border border-[var(--line)]">
                      <p className="eyebrow mb-3">Full Metadata</p>
                      <pre className="text-[12px] font-mono text-[var(--muted)] whitespace-pre-wrap break-all leading-relaxed">
                        {JSON.stringify(entry.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-mono text-[var(--muted)]">
            Showing {(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, totalCount)} of {totalCount}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[12px] font-mono text-[var(--muted)]">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
