interface MiniStat {
  label: string;
  value: string;
  icon: React.ElementType;
}

export default function MiniStatRow({ stats }: { stats: MiniStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 mt-5">
      {stats.map((s) => (
        <div key={s.label} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] flex items-center justify-center shrink-0">
            <s.icon size={14} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-[var(--muted)]">{s.label}</p>
            <p className="text-[13px] font-semibold text-[var(--fg)]">{s.value}</p>
            <div className="h-[2px] w-6 rounded-full bg-[var(--accent)] mt-1" />
          </div>
        </div>
      ))}
    </div>
  );
}
