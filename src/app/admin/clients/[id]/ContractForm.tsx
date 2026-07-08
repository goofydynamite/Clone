"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import GlassCard from "@/components/admin-dashboard/GlassCard";

type Project = { id: string; title: string };

type Milestone = { label: string; percent: number; amount: number; desc: string };

type ContractData = {
  scope: string;
  deliverables: string[];
  exclusions: string;
  start_date: string;
  duration: string;
  end_date: string;
  total: number;
  tax_percent: number;
  currency: string;
  milestones: Milestone[];
  revision_rounds: number;
  extra_revision_rate: number;
  review_window_days: number;
  additional_clauses: string;
  expiry_days: number;
};

const DEFAULT_DELIVERABLES = [
  "Homepage design & development",
  "Inner page templates",
  "Fully responsive design",
  "Custom animations",
  "SEO-optimized structure",
  "Contact form with notifications",
  "Blog/CMS integration",
  "Performance optimization",
];

const DEFAULT_EXCLUSIONS = "Content writing, professional photography, third-party integrations not listed, post-launch maintenance, paid advertising setup.";

type Props = {
  clientId: string;
  clientName: string;
  clientCompany: string;
  projects: Project[];
  onClose: () => void;
  existingContract?: { id: string; title: string; contract_data: ContractData; project_id: string | null };
};

export default function ContractForm({ clientId, clientName, clientCompany, projects, onClose, existingContract }: Props) {
  const router = useRouter();
  const isEdit = !!existingContract;

  const [projectId, setProjectId] = useState(existingContract?.project_id || "");
  const [title, setTitle] = useState(existingContract?.title || "Service Agreement");
  const [scope, setScope] = useState(existingContract?.contract_data?.scope || "");
  const [deliverables, setDeliverables] = useState<string[]>(existingContract?.contract_data?.deliverables || [...DEFAULT_DELIVERABLES]);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [exclusions, setExclusions] = useState(existingContract?.contract_data?.exclusions || DEFAULT_EXCLUSIONS);
  const [startDate, setStartDate] = useState(existingContract?.contract_data?.start_date || "");
  const [duration, setDuration] = useState(existingContract?.contract_data?.duration || "6 Weeks");
  const [endDate, setEndDate] = useState(existingContract?.contract_data?.end_date || "");
  const [total, setTotal] = useState(existingContract?.contract_data?.total || 0);
  const [taxPercent, setTaxPercent] = useState(existingContract?.contract_data?.tax_percent ?? 18);
  const [milestones, setMilestones] = useState<Milestone[]>(
    existingContract?.contract_data?.milestones || [
      { label: "Upon signing", percent: 40, amount: 0, desc: "Advance to commence work" },
      { label: "Design approval", percent: 30, amount: 0, desc: "After mockups approved" },
      { label: "Project launch", percent: 30, amount: 0, desc: "Final payment before handover" },
    ]
  );
  const [revisionRounds, setRevisionRounds] = useState(existingContract?.contract_data?.revision_rounds ?? 2);
  const [extraRevisionRate, setExtraRevisionRate] = useState(existingContract?.contract_data?.extra_revision_rate ?? 2500);
  const [reviewDays, setReviewDays] = useState(existingContract?.contract_data?.review_window_days ?? 5);
  const [additionalClauses, setAdditionalClauses] = useState(existingContract?.contract_data?.additional_clauses || "");
  const [expiryDays, setExpiryDays] = useState(existingContract?.contract_data?.expiry_days ?? 30);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Auto-calculate milestone amounts
  const calculatedMilestones = useMemo(() =>
    milestones.map((m) => ({ ...m, amount: Math.round(total * (m.percent / 100)) })),
    [milestones, total]
  );

  const milestoneTotal = milestones.reduce((s, m) => s + m.percent, 0);

  const addDeliverable = () => {
    if (!newDeliverable.trim()) return;
    setDeliverables((prev) => [...prev, newDeliverable.trim()]);
    setNewDeliverable("");
  };

  const removeDeliverable = (i: number) => {
    setDeliverables((prev) => prev.filter((_, idx) => idx !== i));
  };

  const updateMilestone = (i: number, field: keyof Milestone, value: string | number) => {
    setMilestones((prev) => prev.map((m, idx) => idx === i ? { ...m, [field]: value } : m));
  };

  const addMilestone = () => {
    setMilestones((prev) => [...prev, { label: "", percent: 0, amount: 0, desc: "" }]);
  };

  const removeMilestone = (i: number) => {
    if (milestones.length <= 1) return;
    setMilestones((prev) => prev.filter((_, idx) => idx !== i));
  };

  const buildContractData = (): ContractData => ({
    scope, deliverables, exclusions, start_date: startDate, duration, end_date: endDate,
    total, tax_percent: taxPercent, currency: "INR", milestones: calculatedMilestones,
    revision_rounds: revisionRounds, extra_revision_rate: extraRevisionRate,
    review_window_days: reviewDays, additional_clauses: additionalClauses, expiry_days: expiryDays,
  });

  // Build the rendered content for the client-facing view
  const buildContent = (): string => {
    const lines = [];
    lines.push(`SERVICE AGREEMENT — ${title}\n`);
    lines.push(`Prepared for ${clientName}${clientCompany ? ` · ${clientCompany}` : ""}\n`);
    lines.push(`\nSCOPE OF WORK\n${scope}\n`);
    lines.push(`\nDELIVERABLES`);
    deliverables.forEach((d) => lines.push(`• ${d}`));
    if (exclusions) lines.push(`\nEXCLUSIONS\n${exclusions}`);
    lines.push(`\nTIMELINE\nStart: ${startDate || "TBD"}\nDuration: ${duration}\nCompletion: ${endDate || "TBD"}`);
    lines.push(`\nCOMPENSATION\nTotal: ₹${total.toLocaleString("en-IN")} (inclusive of GST ${taxPercent}%)`);
    lines.push(`\nPayment Schedule:`);
    calculatedMilestones.forEach((m) => lines.push(`• ${m.label}: ${m.percent}% — ₹${m.amount.toLocaleString("en-IN")} — ${m.desc}`));
    lines.push(`\nREVISIONS\n${revisionRounds} rounds included. Extra rounds: ₹${extraRevisionRate.toLocaleString("en-IN")} each. Review window: ${reviewDays} business days.`);
    if (additionalClauses) lines.push(`\nADDITIONAL TERMS\n${additionalClauses}`);
    lines.push(`\nINTELLECTUAL PROPERTY\nUpon full payment, all custom work becomes the exclusive property of the Client. Provider retains portfolio rights unless agreed otherwise.`);
    lines.push(`\nTERMINATION\nEither party may terminate with 14 days written notice. Payment due for completed work.`);
    lines.push(`\nCONFIDENTIALITY\nBoth parties maintain confidentiality of proprietary information. Credentials encrypted with AES-256.`);
    return lines.join("\n");
  };

  const handleSave = async (send: boolean) => {
    if (!scope.trim()) { setError("Scope description is required"); return; }
    if (milestoneTotal !== 100) { setError(`Milestone percentages must total 100% (currently ${milestoneTotal}%)`); return; }
    setSaving(true); setError("");

    const contractData = buildContractData();
    const content = buildContent();

    const payload = {
      ...(isEdit ? { id: existingContract.id } : {}),
      client_id: clientId,
      project_id: projectId || null,
      title,
      content,
      contract_data: contractData,
    };

    const res = await fetch("/api/contracts", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Failed to save");
      setSaving(false);
      return;
    }

    const data = await res.json();

    // If sending, hit the send endpoint
    if (send && data.contract?.id) {
      await fetch("/api/contracts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: data.contract.id }),
      });
    }

    setSaving(false);
    onClose();
    router.refresh();
  };

  return (
    <GlassCard className="mb-6">
      <p className="text-lg font-bold mb-6">{isEdit ? "Edit Contract" : "New Contract"}</p>

      {/* Basics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div>
          <label className="eyebrow block mb-2">Client</label>
          <p className="glass-input w-full bg-[var(--bg-alt)] cursor-not-allowed opacity-70">{clientName}{clientCompany ? ` · ${clientCompany}` : ""}</p>
        </div>
        <div>
          <label className="eyebrow block mb-2">Project</label>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="glass-select w-full">
            <option value="">No project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="eyebrow block mb-2">Contract Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="glass-input w-full" />
        </div>
      </div>

      {/* Scope */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Scope of Work</p>
        <textarea value={scope} onChange={(e) => setScope(e.target.value)} rows={4}
          placeholder="Describe the project scope..."
          className="glass-input w-full resize-none mb-4" />

        <p className="eyebrow mb-2">Deliverables</p>
        <div className="space-y-2 mb-3">
          {deliverables.map((d, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-[var(--accent)] text-xs">●</span>
              <span className="text-sm flex-1">{d}</span>
              <button onClick={() => removeDeliverable(i)} className="text-[var(--muted)] hover:text-red-400 text-xs">✕</button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={newDeliverable} onChange={(e) => setNewDeliverable(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addDeliverable(); } }}
            placeholder="Add deliverable..." className="glass-input flex-1 text-sm" />
          <button onClick={addDeliverable} className="btn-glass text-xs py-2 px-4">Add</button>
        </div>

        <div className="mt-4">
          <label className="eyebrow block mb-2">Exclusions</label>
          <textarea value={exclusions} onChange={(e) => setExclusions(e.target.value)} rows={2}
            className="glass-input w-full resize-none text-sm" />
        </div>
      </div>

      {/* Timeline */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Timeline</p>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="eyebrow block mb-2">Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="glass-select w-full" />
          </div>
          <div>
            <label className="eyebrow block mb-2">Duration</label>
            <select value={duration} onChange={(e) => setDuration(e.target.value)} className="glass-select w-full">
              {["2 Weeks", "4 Weeks", "6 Weeks", "8 Weeks", "12 Weeks", "Custom"].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="eyebrow block mb-2">End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="glass-select w-full" />
          </div>
        </div>
      </div>

      {/* Payment */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Compensation</p>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="eyebrow block mb-2">Total Amount (₹)</label>
            <input type="number" value={total || ""} onChange={(e) => setTotal(parseFloat(e.target.value) || 0)}
              min={0} className="glass-input w-full" />
          </div>
          <div>
            <label className="eyebrow block mb-2">Tax</label>
            <select value={taxPercent} onChange={(e) => setTaxPercent(parseInt(e.target.value))} className="glass-select w-full">
              {[0, 5, 12, 18].map((t) => <option key={t} value={t}>{t}% GST</option>)}
            </select>
          </div>
        </div>

        <p className="eyebrow mb-2">Payment Milestones {milestoneTotal !== 100 && <span className="text-red-400 ml-2">({milestoneTotal}% — must be 100%)</span>}</p>
        <div className="space-y-3 mb-3">
          {milestones.map((m, i) => (
            <div key={i} className="grid grid-cols-[1fr_60px_80px_1fr_30px] gap-2 items-center">
              <input type="text" value={m.label} onChange={(e) => updateMilestone(i, "label", e.target.value)}
                placeholder="Milestone" className="glass-input text-sm" />
              <input type="number" value={m.percent} onChange={(e) => updateMilestone(i, "percent", parseInt(e.target.value) || 0)}
                min={0} max={100} className="glass-input text-sm text-center" />
              <p className="text-sm font-mono text-[var(--muted)] text-right">₹{Math.round(total * (m.percent / 100)).toLocaleString("en-IN")}</p>
              <input type="text" value={m.desc} onChange={(e) => updateMilestone(i, "desc", e.target.value)}
                placeholder="Description" className="glass-input text-sm" />
              <button onClick={() => removeMilestone(i)} className="text-[var(--muted)] hover:text-red-400 text-xs text-center">✕</button>
            </div>
          ))}
        </div>
        <button onClick={addMilestone} className="btn-glass text-xs py-2 px-4">+ Add Milestone</button>
      </div>

      {/* Terms */}
      <div className="mb-8">
        <p className="eyebrow mb-4">Terms</p>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <label className="eyebrow block mb-2">Revision Rounds</label>
            <input type="number" value={revisionRounds} onChange={(e) => setRevisionRounds(parseInt(e.target.value) || 0)}
              min={0} className="glass-input w-full" />
          </div>
          <div>
            <label className="eyebrow block mb-2">Extra Round Rate (₹)</label>
            <input type="number" value={extraRevisionRate} onChange={(e) => setExtraRevisionRate(parseInt(e.target.value) || 0)}
              min={0} className="glass-input w-full" />
          </div>
          <div>
            <label className="eyebrow block mb-2">Review Window (days)</label>
            <input type="number" value={reviewDays} onChange={(e) => setReviewDays(parseInt(e.target.value) || 0)}
              min={1} className="glass-input w-full" />
          </div>
        </div>
        <div className="mb-4">
          <label className="eyebrow block mb-2">Additional Clauses (optional)</label>
          <textarea value={additionalClauses} onChange={(e) => setAdditionalClauses(e.target.value)} rows={3}
            placeholder="Any project-specific terms..." className="glass-input w-full resize-none text-sm" />
        </div>
        <div>
          <label className="eyebrow block mb-2">Contract Expiry (days after sending)</label>
          <input type="number" value={expiryDays} onChange={(e) => setExpiryDays(parseInt(e.target.value) || 30)}
            min={1} className="glass-input w-32" />
        </div>
      </div>

      {/* Error */}
      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button onClick={() => handleSave(false)} disabled={saving} className="btn-glass disabled:opacity-50">
          {saving ? "Saving..." : "Save as Draft"}
        </button>
        <button onClick={() => handleSave(true)} disabled={saving} className="btn-accent disabled:opacity-50">
          {saving ? "Sending..." : "Send for Signature →"}
        </button>
        <button onClick={onClose} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-5 py-3 transition-colors">
          Cancel
        </button>
      </div>
    </GlassCard>
  );
}
