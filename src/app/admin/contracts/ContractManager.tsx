"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GlassCard from "@/components/admin-dashboard/GlassCard";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";
import ContractForm from "../clients/[id]/ContractForm";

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

type Contract = {
  id: string;
  title: string;
  status: string;
  client_id: string;
  project_id: string | null;
  content: string | null;
  contract_data: ContractData | null;
  sent_at: string | null;
  signed_at: string | null;
  signer_name: string | null;
  created_at: string;
  profiles: { full_name: string | null; company: string | null } | null;
};
type Client = { id: string; full_name: string | null };
type Project = { id: string; title: string; client_id: string | null };

const ACCENT = "var(--accent)";

export default function ContractManager({
  contracts,
  clients,
  projects,
}: {
  contracts: Contract[];
  clients: Client[];
  projects: Project[];
}) {
  const router = useRouter();
  const [showPicker, setShowPicker] = useState(false);
  const [newClientId, setNewClientId] = useState("");
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<Contract | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const clientFor = (id: string) => clients.find((c) => c.id === id);
  const projectsFor = (clientId: string) => projects.filter((p) => p.client_id === clientId);

  const handleSend = async (id: string) => {
    setSendingId(id);
    await fetch("/api/contracts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setSendingId(null);
    router.refresh();
  };

  const handleDuplicate = async (c: Contract) => {
    setDuplicatingId(c.id);
    try {
      const res = await fetch(`/api/contracts/${c.id}`);
      const data = await res.json();
      if (data.contract) {
        await fetch("/api/contracts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: c.client_id,
            project_id: c.project_id || null,
            title: `${c.title} (Copy)`,
            content: data.contract.content || "",
            contract_data: data.contract.contract_data || {},
          }),
        });
        router.refresh();
      }
    } catch {
      /* ignore */
    }
    setDuplicatingId(null);
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await fetch(`/api/contracts/${deleteTarget.id}`, { method: "DELETE" });
    setDeleting(false);
    setDeleteTarget(null);
    router.refresh();
  };

  const openEditor = async (c: Contract) => {
    setEditLoading(true);
    setEditingContract(c);
    try {
      const res = await fetch(`/api/contracts/${c.id}`);
      const data = await res.json();
      if (data.contract) setEditingContract(data.contract);
    } catch {
      /* ignore */
    }
    setEditLoading(false);
  };

  const openPreview = async (id: string) => {
    setPreviewId(id);
    setPreviewLoading(true);
    try {
      const res = await fetch(`/api/contracts/${id}`);
      const data = await res.json();
      if (data.contract) setPreviewData(data.contract);
    } catch {
      /* ignore */
    }
    setPreviewLoading(false);
  };

  // ---- EDIT VIEW ----
  if (editingContract) {
    const c = editingContract;
    if (editLoading) {
      return (
        <GlassCard className="p-12 text-center">
          <p className="text-[var(--muted)]">Loading contract...</p>
        </GlassCard>
      );
    }
    return (
      <ContractForm
        clientId={c.client_id}
        clientName={c.profiles?.full_name || "Client"}
        clientCompany={c.profiles?.company || ""}
        projects={projectsFor(c.client_id)}
        onClose={() => setEditingContract(null)}
        existingContract={{
          id: c.id,
          title: c.title,
          contract_data: c.contract_data || ({} as ContractData),
          project_id: c.project_id,
        }}
      />
    );
  }

  // ---- CREATE VIEW ----
  if (showPicker) {
    if (!newClientId) {
      return (
        <GlassCard className="mb-6">
          <p className="text-lg font-bold mb-6">New Contract</p>
          <label className="eyebrow block mb-2">Client</label>
          <select
            value={newClientId}
            onChange={(e) => setNewClientId(e.target.value)}
            className="glass-select w-full max-w-md mb-6"
          >
            <option value="">Select a client...</option>
            {clients.map((cl) => (
              <option key={cl.id} value={cl.id}>
                {cl.full_name || "Unnamed"}
              </option>
            ))}
          </select>
          <div>
            <button onClick={() => setShowPicker(false)} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors px-5 py-3">
              Cancel
            </button>
          </div>
        </GlassCard>
      );
    }
    const client = clientFor(newClientId);
    return (
      <ContractForm
        clientId={newClientId}
        clientName={client?.full_name || "Client"}
        clientCompany={""}
        projects={projectsFor(newClientId)}
        onClose={() => {
          setShowPicker(false);
          setNewClientId("");
        }}
      />
    );
  }

  // ---- PREVIEW MODAL ----
  if (previewId) {
    const previewContract = contracts.find((c) => c.id === previewId);
    return (
      <div className="text-[var(--fg)]">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => {
              setPreviewId(null);
              setPreviewData(null);
            }}
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            &larr; Back to Contracts
          </button>
          <div className="flex items-center gap-3">
            <a
              href={`/api/contracts/${previewId}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              Download PDF &darr;
            </a>
            <StatusBadge status={previewContract?.status || "draft"} />
          </div>
        </div>
        {previewLoading ? (
          <GlassCard className="p-12 text-center">
            <p className="text-[var(--muted)]">Loading contract...</p>
          </GlassCard>
        ) : previewData ? (
          <ContractPreview data={previewData} clientName={previewContract?.profiles?.full_name || "Client"} />
        ) : (
          <GlassCard className="p-12 text-center">
            <p className="text-[var(--muted)]">Failed to load.</p>
          </GlassCard>
        )}
      </div>
    );
  }

  // ---- LIST VIEW ----
  return (
    <>
      <button onClick={() => setShowPicker(true)} className="btn-accent mb-8">
        + New Contract
      </button>

      {contracts.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <p className="text-[var(--fg)] font-semibold mb-2">No contracts yet</p>
          <p className="text-[var(--muted)] text-sm">Create contracts and send them for digital signature.</p>
        </GlassCard>
      ) : (
        <GlassCard padding="none">
          {contracts.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between px-6 py-5 border-b border-[var(--line)] last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-semibold">{c.title}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="ui-label text-[var(--muted)]">
                  {c.profiles?.full_name || "Unknown"}
                  {c.signed_at &&
                    ` - Signed ${new Date(c.signed_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}`}
                  {c.sent_at &&
                    !c.signed_at &&
                    ` - Sent ${new Date(c.sent_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}`}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button onClick={() => openPreview(c.id)} className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
                  Preview
                </button>
                <a
                  href={`/api/contracts/${c.id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  PDF
                </a>
                <button
                  onClick={() => handleDuplicate(c)}
                  disabled={duplicatingId === c.id}
                  className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors disabled:opacity-50"
                >
                  {duplicatingId === c.id ? "Duplicating..." : "Duplicate"}
                </button>
                {c.status !== "signed" && (
                  <button onClick={() => openEditor(c)} className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">
                    Edit
                  </button>
                )}
                {c.status === "draft" && (
                  <button
                    onClick={() => handleSend(c.id)}
                    disabled={sendingId === c.id}
                    className="btn-accent disabled:opacity-50"
                  >
                    {sendingId === c.id ? "Sending..." : "Send"}
                  </button>
                )}
                {c.status !== "signed" && (
                  <button
                    onClick={() => setDeleteTarget({ id: c.id, name: c.title })}
                    className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors"
                  >
                    &#10005;
                  </button>
                )}
              </div>
            </div>
          ))}
        </GlassCard>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete ${deleteTarget?.name || "contract"}`}
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deleting}
      />
    </>
  );
}

function ContractPreview({ data, clientName }: { data: Contract; clientName: string }) {
  const title = data.title || "Service Agreement";
  const createdAt = data.created_at || new Date().toISOString();
  const signerName = data.signer_name;
  const signedAt = data.signed_at;
  const today = new Date(createdAt).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" });
  const d = data.contract_data || ({} as ContractData);

  return (
    <div className="text-[var(--fg)]">
      <div className="min-h-[30vh] flex flex-col items-center justify-center text-center px-8 py-12">
        <p className="text-[10px] font-mono uppercase tracking-[0.4em] mb-4" style={{ color: ACCENT }}>
          Service Agreement
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">{title}</h1>
        <div className="w-12 h-[2px] mb-4" style={{ background: ACCENT }} />
        <p className="text-[var(--muted)]">
          Prepared for <strong className="text-[var(--fg)]">{clientName}</strong>
        </p>
        <p className="text-[10px] font-mono text-[var(--muted)] mt-4">{today}</p>
      </div>

      {d.scope && (
        <div className="px-8 py-6 max-w-[680px] mx-auto">
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: ACCENT }}>
            Scope of Work
          </p>
          <div className="p-5 rounded-xl border border-[var(--line)]">
            <p className="text-[var(--muted)] text-sm leading-relaxed whitespace-pre-wrap">{d.scope}</p>
          </div>
        </div>
      )}

      {Array.isArray(d.deliverables) && d.deliverables.length > 0 && (
        <div className="px-8 py-6 max-w-[680px] mx-auto">
          <p className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: ACCENT }}>
            Deliverables
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
            {d.deliverables.map((item, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 border-b border-[var(--line)]">
                <span className="text-[9px]" style={{ color: ACCENT }}>&#9679;</span>
                <span className="text-sm text-[var(--muted)]">{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {typeof d.total === "number" && (
        <div className="px-8 py-6 max-w-[680px] mx-auto">
          <div
            className="p-6 rounded-xl text-center border-2"
            style={{
              borderColor: "color-mix(in oklab, var(--accent) 35%, transparent)",
              background: "color-mix(in oklab, var(--accent) 4%, transparent)",
            }}
          >
            <p className="text-[8px] font-mono uppercase tracking-[0.3em] mb-2" style={{ color: ACCENT }}>
              Total Investment
            </p>
            <p className="text-3xl font-bold">&#8377;{d.total.toLocaleString("en-IN")}</p>
          </div>
        </div>
      )}

      <div className="px-8 py-8 max-w-[680px] mx-auto">
        <div className="p-6 rounded-xl border border-[var(--line)]">
          <p className="font-bold mb-6">Execution</p>
          <div className="grid grid-cols-2 gap-10">
            <div>
              <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-4">Provider</p>
              <div className="h-12 border-b-2 border-[var(--line)] mb-2 flex items-end pb-1">
                <p className="text-lg italic font-semibold" style={{ color: ACCENT }}>
                  Elif Studio
                </p>
              </div>
              <p className="text-sm font-semibold">Elif Studio</p>
            </div>
            <div>
              <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-4">Client</p>
              <div className="h-12 border-b-2 border-[var(--line)] mb-2 flex items-end pb-1">
                {signerName && (
                  <p className="text-lg italic font-semibold" style={{ color: ACCENT }}>
                    {signerName}
                  </p>
                )}
              </div>
              <p className="text-sm font-semibold">{clientName}</p>
              <p className="text-[var(--muted)] text-xs mt-0.5 font-mono">
                {signedAt
                  ? new Date(signedAt).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" })
                  : "Awaiting signature"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="py-6 text-center">
        <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)]">
          Elif Studio - elifstudio.in - Confidential
        </p>
      </div>
    </div>
  );
}
