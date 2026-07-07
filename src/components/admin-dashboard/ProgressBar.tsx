interface ProgressBarProps {
  value: number;
  variant?: "default" | "success" | "warning" | "danger";
  label?: string;
}

export default function ProgressBar({ value, variant = "default", label }: ProgressBarProps) {
  const fillClass =
    variant === "success" ? "progress-fill-success" :
    variant === "warning" ? "progress-fill-warning" :
    variant === "danger" ? "progress-fill-danger" :
    "progress-fill";

  return (
    <div className="flex items-center gap-3">
      <div className="progress-track flex-1">
        <div className={fillClass} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      {label && <span className="text-[11px] font-mono text-[var(--muted)] shrink-0">{label}</span>}
    </div>
  );
}
