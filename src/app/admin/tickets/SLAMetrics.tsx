"use client";

import { Clock, CheckCircle } from "lucide-react";

type Props = {
  avgFirstResponseMs: number;
  avgResolutionMs: number;
};

function formatDuration(ms: number): string {
  if (ms === 0) return "—";
  const hours = ms / (1000 * 60 * 60);
  if (hours < 1) return `${Math.round(ms / (1000 * 60))}m`;
  if (hours < 24) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function getSLAColor(ms: number): string {
  if (ms === 0) return "text-[var(--muted)]";
  const hours = ms / (1000 * 60 * 60);
  if (hours < 4) return "text-emerald-400";
  if (hours < 24) return "text-amber-400";
  return "text-red-400";
}

function getSLABg(ms: number): string {
  if (ms === 0) return "border-[var(--line)]";
  const hours = ms / (1000 * 60 * 60);
  if (hours < 4) return "border-emerald-500/20 bg-emerald-500/5";
  if (hours < 24) return "border-amber-500/20 bg-amber-500/5";
  return "border-red-500/20 bg-red-500/5";
}

export default function SLAMetrics({ avgFirstResponseMs, avgResolutionMs }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
      <div className={`glass-card p-5 border ${getSLABg(avgFirstResponseMs)}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl bg-[var(--bg-alt)] ${getSLAColor(avgFirstResponseMs)}`}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="eyebrow">Avg First Response</p>
            <p className={`text-xl font-bold mt-1 ${getSLAColor(avgFirstResponseMs)}`}>
              {formatDuration(avgFirstResponseMs)}
            </p>
          </div>
        </div>
        <p className="text-[10px] font-mono text-[var(--muted)] mt-2">
          {avgFirstResponseMs === 0 ? "No data" : "Target: < 4h"}
        </p>
      </div>

      <div className={`glass-card p-5 border ${getSLABg(avgResolutionMs)}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl bg-[var(--bg-alt)] ${getSLAColor(avgResolutionMs)}`}>
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="eyebrow">Avg Resolution Time</p>
            <p className={`text-xl font-bold mt-1 ${getSLAColor(avgResolutionMs)}`}>
              {formatDuration(avgResolutionMs)}
            </p>
          </div>
        </div>
        <p className="text-[10px] font-mono text-[var(--muted)] mt-2">
          {avgResolutionMs === 0 ? "No data" : "Target: < 24h"}
        </p>
      </div>
    </div>
  );
}
