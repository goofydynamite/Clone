"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, Users, FolderKanban, Inbox, AlertTriangle,
  Receipt, MessageSquare, Ticket, ArrowUpRight, CheckCircle2,
  Circle, Rocket, Search, Palette, Code, CheckCircle, Trophy,
} from "lucide-react";

import GlassCard from "@/components/admin-dashboard/GlassCard";
import SmartReminders from "@/components/admin-dashboard/SmartReminders";
import WelcomeCard from "@/components/admin-dashboard/WelcomeCard";
import RevenueAreaChart from "@/components/admin-dashboard/RevenueAreaChart";
import InvoiceBarChart from "@/components/admin-dashboard/InvoiceBarChart";
import { formatINR } from "@/lib/format";

const PHASE_ORDER = ["kickoff", "research", "design", "development", "review", "launched"];
const PHASE_ICONS: Record<string, React.ElementType> = {
  kickoff: Rocket, research: Search, design: Palette,
  development: Code, review: CheckCircle, launched: Trophy,
};
const PHASE_LABELS: Record<string, string> = {
  kickoff: "Kick-off", research: "Research", design: "Design",
  development: "Development", review: "Review", launched: "Launched",
};

type DashboardData = {
  adminName: string | null;
  revenueTrend: Array<{ label: string; value: number }>;
  invoiceTrend: Array<{ label: string; value: number }>;
  totalRevenue: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  pendingAmount: number;
  overdueAmount: number;
  pendingCount: number;
  overdueCount: number;
  clientCount: number;
  projectCount: number;
  submissionCount: number;
  unreadSubmissions: number;
  openTickets: number;
  unreadMessages: number;
  pipeline: Array<{
    id: string; title: string; status: string; updated_at: string;
    profiles: { full_name: string } | null;
  }>;
  activity: Array<{
    id: string; action: string; entity_type: string; created_at: string;
    metadata: Record<string, unknown> | null;
    profiles: { full_name: string } | null;
  }>;
  clientActivity: Array<{
    id: string; action: string; created_at: string;
    metadata: Record<string, unknown> | null;
    profiles: { full_name: string } | null;
  }>;
  expiringContracts: Array<{ id: string; title: string; expires_at: string; client_name: string }>;
  clients: Array<{ id: string; name: string; company: string | null; active: boolean; projectCount: number; hasActive: boolean; health: string }>;
  recentPayments: Array<{ id: string; invoice_number: string; total: number; paid_at: string; profiles: { full_name: string } | null }>;
};

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedTab, setFeedTab] = useState<"all" | "clients" | "payments">("all");

  useEffect(() => {
    fetch(`/api/admin/dashboard?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-[var(--bg-alt)] rounded skeleton" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[var(--bg-alt)] rounded-xl skeleton" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-[var(--muted)]">Failed to load dashboard.</p>;

  const revenueChange = data.lastMonthRevenue > 0
    ? Math.round(((data.thisMonthRevenue - data.lastMonthRevenue) / data.lastMonthRevenue) * 100)
    : data.thisMonthRevenue > 0 ? 100 : 0;

  const pipelineByPhase = PHASE_ORDER.map((phase) => ({
    phase,
    label: PHASE_LABELS[phase],
    icon: PHASE_ICONS[phase],
    projects: data.pipeline.filter((p) => p.status === phase),
  }));

  const feedItems = feedTab === "clients"
    ? data.clientActivity
    : feedTab === "payments"
    ? data.activity.filter((a) => a.action === "payment_completed" || a.action === "payment_captured_webhook")
    : data.activity;

  const now = Date.now();

  return (
    <div className="max-w-[1400px]">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--fg)] tracking-tight">Dashboard</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/clients/new" className="btn-accent text-xs py-2 px-4">+ Client</Link>
          <Link href="/admin/invoices/new" className="btn-glass text-xs py-2 px-4">+ Invoice</Link>
          <Link href="/admin/projects/new" className="btn-glass text-xs py-2 px-4">+ Project</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[var(--muted)] mb-2">Total Revenue</p>
              <p className="text-4xl font-bold text-[var(--fg)] tracking-tight">{formatINR(data.totalRevenue)}</p>
            </div>
            <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono ${revenueChange >= 0 ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
              {revenueChange >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {revenueChange >= 0 ? "+" : ""}{revenueChange}%
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[var(--line)]">
            <div>
              <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">This Month</p>
              <p className="text-lg font-semibold text-[var(--fg)]">{formatINR(data.thisMonthRevenue)}</p>
            </div>
            <div>
              <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">Pending</p>
              <p className="text-lg font-semibold text-amber-400">{formatINR(data.pendingAmount)}</p>
              <p className="text-[10px] text-[var(--muted)]">{data.pendingCount} invoice{data.pendingCount !== 1 ? "s" : ""}</p>
            </div>
            <div>
              <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">Overdue</p>
              <p className="text-lg font-semibold text-red-400">{formatINR(data.overdueAmount)}</p>
              <p className="text-[10px] text-[var(--muted)]">{data.overdueCount} invoice{data.overdueCount !== 1 ? "s" : ""}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between">
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[var(--muted)] mb-4">Snapshot</p>
          <div className="space-y-4 flex-1">
            <SnapshotRow icon={Users} label="Clients" value={data.clientCount} href="/admin/clients" />
            <SnapshotRow icon={FolderKanban} label="Projects" value={data.projectCount} href="/admin/projects" />
            <SnapshotRow icon={Ticket} label="Open Tickets" value={data.openTickets} href="/admin/tickets" accent={data.openTickets > 0} />
            <SnapshotRow icon={MessageSquare} label="Unread Messages" value={data.unreadMessages} href="/admin/projects" accent={data.unreadMessages > 0} />
            <SnapshotRow icon={Inbox} label="Submissions" value={data.unreadSubmissions} href="/admin/submissions" accent={data.unreadSubmissions > 0} suffix={`/ ${data.submissionCount}`} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2">
          <WelcomeCard name={data.adminName || "Admin"} />
        </div>
        <div className="glass-card p-6 flex flex-col h-[340px]">
          <p className="text-[15px] font-semibold text-[var(--fg)] mb-1">This Month</p>
          <p className="text-[11px] text-[var(--muted)] mb-6">Snapshot of recent activity</p>
          <div className="flex-1 flex flex-col justify-center gap-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[var(--muted)]">New clients</span>
              <span className="text-xl font-bold text-[var(--fg)]">{data.clientCount}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.min(100, data.clientCount * 10)}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[var(--muted)]">Active projects</span>
              <span className="text-xl font-bold text-[var(--fg)]">{data.projectCount}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill progress-fill-success" style={{ width: `${Math.min(100, data.projectCount * 10)}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[15px] font-semibold text-[var(--fg)]">Sales overview</p>
          </div>
          <p className="text-[12px] text-green-400 mb-4">
            {data.revenueTrend.length >= 2 && data.revenueTrend[data.revenueTrend.length - 1].value >= data.revenueTrend[data.revenueTrend.length - 2].value ? "▲" : "▼"} revenue collected, last 9 months
          </p>
          <RevenueAreaChart data={data.revenueTrend} />
        </div>

        <div className="glass-card p-6">
          <p className="text-[15px] font-semibold text-[var(--fg)] mb-1">Invoices Issued</p>
          <p className="text-[12px] text-[var(--muted)] mb-4">last 9 months</p>
          <InvoiceBarChart data={data.invoiceTrend} />
        </div>
      </div>

      <SmartReminders />

      {data.expiringContracts.length > 0 && (
        <div className="glass-card p-5 border border-amber-500/20 bg-amber-500/5 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <p className="text-sm font-semibold text-amber-400">
              {data.expiringContracts.length} contract{data.expiringContracts.length > 1 ? "s" : ""} expiring within 7 days
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.expiringContracts.map((c) => {
              const daysLeft = Math.max(0, Math.ceil((new Date(c.expires_at).getTime() - now) / 86400000));
              return (
                <Link key={c.id} href="/admin/contracts"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-alt)] hover:bg-[var(--bg-alt)]/80 transition-colors text-xs">
                  <span className="text-[var(--fg)]">{c.title}</span>
                  <span className="text-[var(--muted)]">·</span>
                  <span className="text-[var(--muted)]">{c.client_name}</span>
                  <span className={`font-mono font-bold ${daysLeft <= 2 ? "text-red-400" : "text-amber-400"}`}>
                    {daysLeft === 0 ? "today" : `${daysLeft}d`}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
        <div className="lg:col-span-5 glass-card p-5">
          <div className="flex items-center justify-between mb-5">
            <p className="text-[15px] font-semibold text-[var(--fg)]">Pipeline</p>
            <Link href="/admin/projects" className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors uppercase tracking-wider">
              All projects →
            </Link>
          </div>
          <div className="space-y-1">
            {pipelineByPhase.map((group) => {
              const Icon = group.icon;
              if (group.projects.length === 0) return null;
              return (
                <div key={group.phase}>
                  <div className="flex items-center gap-2 py-2">
                    <Icon size={13} className="text-[var(--accent)]" />
                    <p className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)]">{group.label}</p>
                    <span className="text-[9px] font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-1.5 py-0.5 rounded">{group.projects.length}</span>
                  </div>
                  {group.projects.map((p) => {
                    const daysInPhase = Math.floor((now - new Date(p.updated_at).getTime()) / 86400000);
                    return (
                      <Link key={p.id} href={`/admin/projects/${p.id}`}
                        className="flex items-center justify-between py-2.5 pl-5 pr-1 rounded-lg hover:bg-[var(--bg-alt)] transition-colors group">
                        <div className="min-w-0">
                          <p className="text-[13px] text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">{p.title}</p>
                          <p className="text-[10px] text-[var(--muted)]">{p.profiles?.full_name || "Unassigned"}</p>
                        </div>
                        <span className="text-[9px] font-mono text-[var(--muted)] shrink-0 ml-2">{daysInPhase}d</span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
            {data.pipeline.length === 0 && <p className="text-[var(--muted)] text-sm py-4 text-center">No active projects</p>}
          </div>
        </div>

        <div className="lg:col-span-3 glass-card p-5">
          <div className="flex items-center justify-between mb-5">
            <p className="text-[15px] font-semibold text-[var(--fg)]">Recent Payments</p>
            <Link href="/admin/finance" className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors uppercase tracking-wider">
              Finance →
            </Link>
          </div>
          {data.recentPayments.length === 0 ? (
            <p className="text-[var(--muted)] text-sm py-4 text-center">No payments yet</p>
          ) : (
            <div className="space-y-0">
              {data.recentPayments.map((p) => (
                <Link key={p.id} href={`/admin/invoices/${p.id}`}
                  className="flex items-center justify-between py-3 border-t border-[var(--line)] first:border-t-0 hover:bg-[var(--bg-alt)] -mx-2 px-2 rounded-lg transition-colors">
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[var(--fg)] truncate">{p.profiles?.full_name || "Client"}</p>
                    <p className="text-[10px] text-[var(--muted)]">{p.invoice_number}</p>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className="text-[13px] font-mono font-semibold text-green-400">{formatINR(Number(p.total))}</p>
                    <p className="text-[9px] text-[var(--muted)]">{timeAgo(p.paid_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[15px] font-semibold text-[var(--fg)]">Live Feed</p>
            <div className="flex gap-1">
              {(["all", "clients", "payments"] as const).map((tab) => (
                <button key={tab} onClick={() => setFeedTab(tab)}
                  className={`text-[9px] font-mono uppercase tracking-wider px-2 py-1 rounded transition-colors ${feedTab === tab ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}>
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-0 max-h-[360px] overflow-y-auto portal-scroll">
            {feedItems.length === 0 ? (
              <p className="text-[var(--muted)] text-sm py-4 text-center">No activity</p>
            ) : feedItems.slice(0, 15).map((a) => (
              <div key={a.id} className="flex items-start gap-3 py-2.5 border-t border-[var(--line)] first:border-t-0">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${getActionColor(a.action)}`}>
                  {getActionIcon(a.action)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] text-[var(--fg)] leading-relaxed">
                    {a.profiles?.full_name && <span className="font-medium">{a.profiles.full_name} </span>}
                    {formatAction(a.action, a.metadata)}
                  </p>
                  <p className="text-[9px] font-mono text-[var(--muted)] mt-0.5">{timeAgo(a.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <GlassCard>
        <div className="flex items-center justify-between mb-5">
          <p className="text-[15px] font-semibold text-[var(--fg)]">Client Health</p>
          <Link href="/admin/clients" className="text-[10px] font-mono text-[var(--accent)] hover:text-[var(--fg)] transition-colors uppercase tracking-wider">
            All clients →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {data.clients.slice(0, 18).map((c) => (
            <Link key={c.id} href={`/admin/clients/${c.id}`}
              className="p-3 rounded-xl border border-[var(--line)] hover:border-[var(--accent)]/30 hover:bg-[var(--bg-alt)] transition-all group">
              <div className="flex items-center gap-2 mb-2">
                <HealthDot health={c.health} />
                <p className="text-[12px] font-medium text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors truncate">{c.name}</p>
              </div>
              <p className="text-[10px] text-[var(--muted)]">
                {c.projectCount} project{c.projectCount !== 1 ? "s" : ""}
              </p>
            </Link>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function SnapshotRow({ icon: Icon, label, value, href, accent, suffix }: {
  icon: React.ElementType; label: string; value: number; href: string; accent?: boolean; suffix?: string;
}) {
  return (
    <Link href={href} className="flex items-center justify-between group">
      <div className="flex items-center gap-2.5">
        <Icon size={14} className="text-[var(--muted)] group-hover:text-[var(--accent)] transition-colors" />
        <span className="text-[12px] text-[var(--muted)] group-hover:text-[var(--fg)] transition-colors">{label}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className={`text-[14px] font-mono font-semibold ${accent ? "text-[var(--accent)]" : "text-[var(--fg)]"}`}>{value}</span>
        {suffix && <span className="text-[11px] text-[var(--muted)]">{suffix}</span>}
        <ArrowUpRight size={12} className="text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </Link>
  );
}

function HealthDot({ health }: { health: string }) {
  const colors: Record<string, string> = {
    green: "bg-green-400", red: "bg-red-400", yellow: "bg-amber-400", blue: "bg-blue-400", gray: "bg-[var(--muted)]",
  };
  return <span className={`w-2 h-2 rounded-full shrink-0 ${colors[health] || colors.gray}`} />;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function getActionColor(action: string): string {
  if (action.includes("payment") || action.includes("paid")) return "bg-green-500/15";
  if (action.includes("ticket")) return "bg-amber-500/15";
  if (action.includes("contract")) return "bg-purple-500/15";
  if (action.includes("invoice")) return "bg-blue-500/15";
  if (action.includes("client") || action.includes("logged")) return "bg-cyan-500/15";
  return "bg-[var(--bg-alt)]";
}

function getActionIcon(action: string): React.ReactNode {
  if (action.includes("payment") || action.includes("paid")) return <CheckCircle2 size={12} className="text-green-400" />;
  if (action.includes("ticket")) return <Ticket size={12} className="text-amber-400" />;
  if (action.includes("contract")) return <Receipt size={12} className="text-purple-400" />;
  if (action.includes("invoice")) return <Receipt size={12} className="text-blue-400" />;
  if (action.includes("logged")) return <Users size={12} className="text-cyan-400" />;
  return <Circle size={12} className="text-[var(--muted)]" />;
}

function formatAction(action: string, metadata: Record<string, unknown> | null): string {
  const m = metadata || {};
  switch (action) {
    case "client_created": return "was added as a client";
    case "client_logged_in": return "logged in";
    case "invoice_created": return `created invoice ${m.invoice_number || ""}`;
    case "invoice_sent": return `sent invoice ${m.invoice_number || ""}`;
    case "invoice_updated": return "updated an invoice";
    case "invoice_viewed": return `viewed invoice ${m.invoice_number || ""}`;
    case "payment_completed": return `paid ${m.amount ? "₹" + Number(m.amount).toLocaleString("en-IN") : "an invoice"}`;
    case "payment_captured_webhook": return "payment captured via webhook";
    case "contract_signed": return "signed a contract";
    case "contract_viewed": return "viewed a contract";
    case "ticket_created": return "created a support ticket";
    case "feedback_submitted": return "submitted feedback";
    case "brief_submitted": return "submitted a project brief";
    case "message_sent": return "sent a message";
    case "status_changed": return `project moved to ${m.new_status || "next phase"}`;
    case "recurring_invoice_generated": return `auto-generated invoice ${m.invoice_number || ""}`;
    default: return action.replace(/_/g, " ");
  }
}
