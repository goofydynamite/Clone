const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  draft: { bg: "bg-zinc-500/10", text: "text-zinc-400", dot: "bg-zinc-400" },
  sent: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400" },
  pending: { bg: "bg-amber-500/10", text: "text-amber-400", dot: "bg-amber-400" },
  paid: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-400" },
  overdue: { bg: "bg-red-500/10", text: "text-red-400", dot: "bg-red-400" },
  partial: { bg: "bg-orange-500/10", text: "text-orange-400", dot: "bg-orange-400" },
  cancelled: { bg: "bg-zinc-500/10", text: "text-zinc-500", dot: "bg-zinc-500" },
  kickoff: { bg: "bg-amber-500/10", text: "text-amber-400", dot: "bg-amber-400" },
  research: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400" },
  design: { bg: "bg-purple-500/10", text: "text-purple-400", dot: "bg-purple-400" },
  development: { bg: "bg-orange-500/10", text: "text-orange-400", dot: "bg-orange-400" },
  review: { bg: "bg-cyan-500/10", text: "text-cyan-400", dot: "bg-cyan-400" },
  launched: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-400" },
  open: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400" },
  in_progress: { bg: "bg-blue-500/10", text: "text-blue-400", dot: "bg-blue-400" },
  active: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-400" },
  inactive: { bg: "bg-zinc-500/10", text: "text-zinc-500", dot: "bg-zinc-500" },
  signed: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-400" },
  expired: { bg: "bg-red-500/10", text: "text-red-400", dot: "bg-red-400" },
};

export default function StatusBadge({ status, pulse }: { status: string; pulse?: boolean }) {
  const style = STATUS_STYLES[status] || { bg: "bg-zinc-500/10", text: "text-zinc-400", dot: "bg-zinc-400" };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider ${style.bg} ${style.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot} ${pulse ? "status-dot-pulse" : ""}`} />
      {status.replace(/_/g, " ")}
    </span>
  );
}
