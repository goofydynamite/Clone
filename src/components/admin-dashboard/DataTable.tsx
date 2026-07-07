import GlassCard from "./GlassCard";

interface Column {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  width?: string;
}

interface DataTableProps {
  title?: string;
  subtitle?: string;
  columns: Column[];
  actions?: React.ReactNode;
  filters?: React.ReactNode;
  children: React.ReactNode;
  emptyMessage?: string;
  isEmpty?: boolean;
}

export default function DataTable({
  title, subtitle, columns, actions, filters, children,
  emptyMessage = "No data yet", isEmpty = false,
}: DataTableProps) {
  const gridTemplate = columns.map((c) => c.width || "1fr").join(" ");

  return (
    <GlassCard padding="none" className="overflow-hidden">
      {(title || actions) && (
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--line)]">
          <div>
            {title && <h3 className="text-[15px] font-semibold text-[var(--fg)]">{title}</h3>}
            {subtitle && <p className="text-[11px] text-[var(--muted)] mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </div>
      )}

      {filters && <div className="px-6 py-4 border-b border-[var(--line)]">{filters}</div>}

      <div className="hidden md:grid px-6 py-3 border-b border-[var(--line)]" style={{ gridTemplateColumns: gridTemplate }}>
        {columns.map((col) => (
          <div
            key={col.key}
            className={`text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] ${
              col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : ""
            }`}
          >
            {col.label}
          </div>
        ))}
      </div>

      <div>
        {isEmpty ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[var(--muted)] text-sm">{emptyMessage}</p>
          </div>
        ) : (
          children
        )}
      </div>
    </GlassCard>
  );
}
