import { Smile } from "lucide-react";

interface SatisfactionGaugeProps {
  label: string;
  sublabel: string;
  percent: number;
}

export default function SatisfactionGauge({ label, sublabel, percent }: SatisfactionGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 80;
  const circumference = Math.PI * r;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="glass-card p-6 h-[340px] flex flex-col">
      <p className="text-[15px] font-semibold text-[var(--fg)]">{label}</p>
      <p className="text-[11px] text-[var(--muted)] mb-2">{sublabel}</p>

      <div className="flex-1 flex items-center justify-center">
        <svg viewBox="0 0 200 110" className="w-full max-w-[220px]">
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--line)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
          <circle cx="100" cy="100" r="18" fill="var(--accent)" />
          <foreignObject x="82" y="82" width="36" height="36">
            <div className="w-full h-full flex items-center justify-center">
              <Smile size={18} className="text-white" />
            </div>
          </foreignObject>
        </svg>
      </div>

      <div className="rounded-2xl bg-[var(--glass-grad)] px-5 py-4 flex items-center justify-between -translate-y-4">
        <span className="text-[11px] text-[var(--muted)]">0%</span>
        <div className="text-center">
          <p className="text-2xl font-bold text-[var(--fg)]">{clamped}%</p>
          <p className="text-[10px] text-[var(--muted)]">Based on data</p>
        </div>
        <span className="text-[11px] text-[var(--muted)]">100%</span>
      </div>
    </div>
  );
}
