import {
  TrendingUp, FolderKanban, Users, Inbox, Receipt, Clock,
  MessageSquare, FileText, CreditCard, ArrowDownCircle,
  IndianRupee, Shield,
} from "lucide-react";

import Sparkline from "./Sparkline";

const ICON_MAP: Record<string, React.ElementType> = {
  TrendingUp, FolderKanban, Users, Inbox, Receipt, Clock,
  MessageSquare, FileText, CreditCard, ArrowDownCircle,
  IndianRupee, Shield,
};

interface IconStatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: string;
  iconColor?: string;
  accent?: boolean;
  sparklineData?: number[];
  sparklineColor?: string;
}

export default function IconStatCard({ label, value, subtitle, icon, iconColor, accent, sparklineData, sparklineColor }: IconStatCardProps) {
  const Icon = ICON_MAP[icon] || Receipt;
  const colorClass = iconColor || "from-blue-500/20 to-blue-600/10 text-blue-400";

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClass} flex items-center justify-center flex-shrink-0`}>
          <Icon size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)] mb-1">{label}</p>
          <div className="flex items-center gap-3">
            <p className={`text-xl font-bold leading-none ${accent ? "text-[var(--accent)]" : "text-[var(--fg)]"}`}>{value}</p>
            {sparklineData && sparklineData.length >= 2 && <Sparkline data={sparklineData} color={sparklineColor} />}
          </div>
          {subtitle && <p className="text-[11px] text-[var(--muted)] mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
