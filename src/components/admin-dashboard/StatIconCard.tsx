interface StatIconCardProps {
  label: string;
  value: string;
  change?: string;
  changePositive?: boolean;
  icon: React.ElementType;
}

export default function StatIconCard({ label, value, change, changePositive, icon: Icon }: StatIconCardProps) {
  return (
    <div className="glass-card p-5 flex items-center justify-between">
      <div className="min-w-0">
        <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-2 truncate">{label}</p>
        <p className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-[var(--fg)] tracking-tight">{value}</span>
          {change && (
            <span className={`text-[11px] font-mono ${changePositive ? "text-green-400" : "text-red-400"}`}>{change}</span>
          )}
        </p>
      </div>
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] flex items-center justify-center shrink-0">
        <Icon size={18} className="text-white" />
      </div>
    </div>
  );
}
