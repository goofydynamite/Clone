interface ClientOverviewCardProps {
  activeClients: number;
  overdueClients: number;
  collectionRate: number;
}

export default function ClientOverviewCard({ activeClients, overdueClients, collectionRate }: ClientOverviewCardProps) {
  const clamped = Math.max(0, Math.min(100, collectionRate));
  const r = 80;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="glass-card p-6 h-[340px] flex flex-col">
      <p className="text-[15px] font-semibold text-[var(--fg)] mb-6">Client Overview</p>

      <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
        <div className="flex flex-col gap-4 w-full sm:w-auto">
          <div className="rounded-2xl bg-[var(--glass-grad)] p-4 min-w-[140px]">
            <p className="text-[11px] text-[var(--muted)] mb-1">Active</p>
            <p className="text-lg font-bold text-[var(--fg)]">{activeClients} clients</p>
          </div>
          <div className="rounded-2xl bg-[var(--glass-grad)] p-4 min-w-[140px]">
            <p className="text-[11px] text-[var(--muted)] mb-1">Overdue</p>
            <p className="text-lg font-bold text-[var(--fg)]">{overdueClients} clients</p>
          </div>
        </div>

        <div className="relative w-[140px] h-[140px] shrink-0 mx-auto">
          <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
            <circle cx="100" cy="100" r={r} fill="none" stroke="var(--line)" strokeWidth="14" />
            <circle
              cx="100" cy="100" r={r} fill="none" stroke="#22c55e" strokeWidth="14"
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-[10px] text-[var(--muted)]">Collection</p>
            <p className="text-2xl font-bold text-[var(--fg)]">{clamped}%</p>
            <p className="text-[10px] text-[var(--muted)]">Rate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
