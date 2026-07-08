"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Clock } from "lucide-react";

type Installment = {
  id: string;
  installment_number: number;
  amount: number;
  due_date: string;
  status: string;
  paid_at: string | null;
};

type Props = {
  invoiceId: string;
  total: number;
  role: "admin" | "client";
};

export default function InstallmentPlan({ invoiceId, total, role }: Props) {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState<string | null>(null);
  const router = useRouter();

  const fetchInstallments = async () => {
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/installments`, { cache: "no-store" });
      const data = await res.json();
      setInstallments(data.installments || []);
    } catch {
      /* ignore */
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchInstallments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  const handleMarkPaid = async (installmentId: string) => {
    setMarking(installmentId);
    await fetch(`/api/invoices/${invoiceId}/installments`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_paid", installment_id: installmentId }),
    });
    await fetchInstallments();
    setMarking(null);
    router.refresh();
  };

  const handleRemovePlan = async () => {
    if (!confirm("Remove the payment plan? This will revert to a single payment.")) return;
    await fetch(`/api/invoices/${invoiceId}/installments`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_plan" }),
    });
    router.refresh();
  };

  if (loading) {
    return (
      <div className="glass-card p-5 mb-8 animate-pulse">
        <div className="h-20 bg-[var(--bg-alt)] rounded" />
      </div>
    );
  }

  if (installments.length === 0) return null;

  const paidAmount = installments.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.amount), 0);
  const paidPct = total > 0 ? Math.round((paidAmount / total) * 100) : 0;
  const nextUnpaid = installments.find((i) => i.status === "pending");

  return (
    <div className="glass-card p-5 mb-8">
      <div className="flex items-center justify-between mb-4">
        <p className="eyebrow">Payment Plan</p>
        <span className="text-[11px] font-mono text-[var(--accent)]">{paidPct}% paid</span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-[var(--line)] rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-green-500 rounded-full transition-all duration-500"
          style={{ width: `${paidPct}%` }}
        />
      </div>

      {/* Installments */}
      <div className="space-y-0">
        {installments.map((inst) => {
          const isPaid = inst.status === "paid";
          const isNext = !isPaid && inst.id === nextUnpaid?.id;
          const daysUntil = Math.ceil((new Date(inst.due_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

          return (
            <div
              key={inst.id}
              className={`flex items-center gap-3 py-3 border-t border-[var(--line)] first:border-t-0 ${
                isNext ? "bg-[var(--accent)]/5 -mx-5 px-5 rounded-lg" : ""
              }`}
            >
              {/* Status icon */}
              {isPaid ? (
                <CheckCircle2 size={18} className="text-green-400 shrink-0" />
              ) : isNext ? (
                <Clock size={18} className="text-[var(--accent)] shrink-0" />
              ) : (
                <Circle size={18} className="text-[var(--muted)] shrink-0" />
              )}

              {/* Details */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${isPaid ? "text-[var(--muted)]" : "text-[var(--fg)]"}`}>
                  Installment {inst.installment_number}
                </p>
                <p className="text-[10px] text-[var(--muted)]">
                  Due {new Date(inst.due_date).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                  {isPaid && inst.paid_at &&
                    ` · Paid ${new Date(inst.paid_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}`}
                  {!isPaid && daysUntil < 0 && ` · ${Math.abs(daysUntil)}d overdue`}
                  {!isPaid && daysUntil === 0 && " · Due today"}
                  {!isPaid && daysUntil > 0 && daysUntil <= 7 && ` · ${daysUntil}d left`}
                </p>
              </div>

              {/* Amount */}
              <p className={`font-mono text-sm shrink-0 ${isPaid ? "text-green-400 line-through" : "text-[var(--fg)] font-semibold"}`}>
                ₹{Number(inst.amount).toLocaleString("en-IN")}
              </p>

              {/* Admin: Mark as paid */}
              {role === "admin" && !isPaid && (
                <button
                  onClick={() => handleMarkPaid(inst.id)}
                  disabled={marking === inst.id}
                  className="ui-label text-green-400 hover:text-green-300 transition-colors disabled:opacity-50 shrink-0"
                >
                  {marking === inst.id ? "..." : "Mark Paid"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Admin: Remove plan */}
      {role === "admin" && (
        <div className="mt-4 pt-4 border-t border-[var(--line)]">
          <button onClick={handleRemovePlan} className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors text-xs">
            Remove Payment Plan
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Create Plan Modal (Admin only) ───

export function CreateInstallmentPlan({
  invoiceId,
  total,
  onCreated,
}: {
  invoiceId: string;
  total: number;
  onCreated: () => void;
}) {
  const [count, setCount] = useState(2);
  const [installments, setInstallments] = useState<{ amount: number; due_date: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Auto-generate equal installments when count changes
  useEffect(() => {
    const perInstallment = Math.floor(total / count);
    const remainder = total - perInstallment * count;
    const today = new Date();
    const newInstallments = Array.from({ length: count }, (_, i) => {
      const date = new Date(today);
      date.setMonth(date.getMonth() + i + 1);
      return {
        amount: i === 0 ? perInstallment + remainder : perInstallment,
        due_date: date.toISOString().split("T")[0],
      };
    });
    setInstallments(newInstallments);
  }, [count, total]);

  const updateAmount = (i: number, val: number) => {
    const next = [...installments];
    next[i] = { ...next[i], amount: val };
    setInstallments(next);
  };

  const updateDate = (i: number, val: string) => {
    const next = [...installments];
    next[i] = { ...next[i], due_date: val };
    setInstallments(next);
  };

  const sum = installments.reduce((s, i) => s + Number(i.amount), 0);
  const isValid = Math.abs(sum - total) <= 1 && installments.every((i) => i.due_date);

  const handleCreate = async () => {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/invoices/${invoiceId}/installments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ installments }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to create plan");
      setSaving(false);
      return;
    }
    setSaving(false);
    onCreated();
  };

  return (
    <div className="glass-card p-6 mb-8">
      <p className="eyebrow mb-4">Create Payment Plan</p>
      <p className="text-sm text-[var(--muted)] mb-4">
        Split ₹{total.toLocaleString("en-IN")} into installments
      </p>

      <div className="mb-4">
        <label className="eyebrow block mb-2">Number of Installments</label>
        <div className="flex gap-2">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => setCount(n)}
              className={`px-4 py-2 rounded-lg text-sm font-mono transition-colors ${
                count === n
                  ? "bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30"
                  : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 mb-4">
        {installments.map((inst, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto_auto] gap-3 items-center">
            <div>
              <label className="text-[9px] font-mono text-[var(--muted)] uppercase">Installment {i + 1}</label>
            </div>
            <div>
              <input
                type="number"
                value={inst.amount || ""}
                onChange={(e) => updateAmount(i, parseFloat(e.target.value) || 0)}
                className="glass-input w-32 text-right"
                placeholder="Amount"
              />
            </div>
            <div>
              <input
                type="date"
                value={inst.due_date}
                onChange={(e) => updateDate(i, e.target.value)}
                className="glass-select"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[var(--muted)]">
          Total: ₹{sum.toLocaleString("en-IN")}
          {Math.abs(sum - total) > 1 && (
            <span className="text-red-400 ml-2">(should be ₹{total.toLocaleString("en-IN")})</span>
          )}
        </p>
      </div>

      {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

      <button onClick={handleCreate} disabled={saving || !isValid} className="btn-accent disabled:opacity-50">
        {saving ? "Creating..." : "Create Payment Plan"}
      </button>
    </div>
  );
}
