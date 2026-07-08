"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PillTabs from "@/components/admin-dashboard/PillTabs";
import GlassCard from "@/components/admin-dashboard/GlassCard";
import IconStatCard from "@/components/admin-dashboard/IconStatCard";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import ProgressBar from "@/components/admin-dashboard/ProgressBar";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";
import ContractForm from "./ContractForm";
import { formatINR, timeAgo } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

const allStatuses = ["kickoff", "research", "design", "development", "review", "launched"];

type Props = {
  client: { id: string; full_name: string | null; company: string | null; phone: string | null; is_active: boolean; created_at: string };
  projects: Array<{ id: string; title: string; status: string; created_at: string }>;
  invoices: Array<{ id: string; invoice_number: string; total: number; status: string; due_date: string | null; created_at: string }>;
  contracts: Array<{ id: string; title: string; status: string; created_at: string; signed_at: string | null }>;
  documents: Array<{ id: string; name: string; file_url: string; category: string; file_size: number | null; created_at: string; projects: { title: string } | null }>;
  credentials: Array<{ id: string; service_name: string; url: string | null; username: string | null; password_encrypted: string | null; updated_at: string; projects: { title: string } | null }>;
  activity: Array<{ id: string; action: string; entity_type: string; metadata: Record<string, unknown> | null; created_at: string }>;
  totalBilled: number;
  totalPaid: number;
  outstanding: number;
  counts: { projects: number; invoices: number; contracts: number; documents: number; credentials: number };
};

const tabs = [
  { key: "overview", label: "Overview" },
  { key: "projects", label: "Projects" },
  { key: "invoices", label: "Invoices" },
  { key: "contracts", label: "Contracts" },
  { key: "documents", label: "Documents" },
  { key: "credentials", label: "Credentials" },
];

export default function ClientDetailTabs({
  client, projects, invoices, contracts, documents, credentials, activity,
  totalBilled, totalPaid, outstanding, counts,
}: Props) {
  const [activeTab, setActiveTab] = useState("overview");
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  const handleArchive = async () => {
    setArchiving(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ is_active: !client.is_active }).eq("id", client.id);
    setArchiving(false);
    setArchiveOpen(false);
    router.refresh();
  };

  const handlePermanentDelete = async () => {
    setDeleting(true);
    await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
    setDeleting(false);
    setDeleteOpen(false);
    router.push("/admin/clients");
  };

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <IconStatCard label="Total Billed" value={formatINR(totalBilled)} icon="Receipt" iconColor="from-blue-500/20 to-blue-600/10 text-blue-400" />
        <IconStatCard label="Total Paid" value={formatINR(totalPaid)} icon="CreditCard" iconColor="from-emerald-500/20 to-emerald-600/10 text-emerald-400" />
        <IconStatCard label="Outstanding" value={formatINR(outstanding)} icon="Clock" iconColor="from-amber-500/20 to-amber-600/10 text-amber-400" accent={outstanding > 0} />
      </div>

      {/* Tabs */}
      <PillTabs tabs={tabs.map((t) => ({ ...t }))} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Quick actions */}
          <GlassCard>
            <p className="eyebrow mb-4">Quick Actions</p>
            <div className="flex flex-wrap gap-3">
              <Link href={`/admin/projects/new?client=${client.id}`} className="btn-accent">+ Project</Link>
              <Link href={`/admin/invoices/new?client=${client.id}`} className="btn-glass">+ Invoice</Link>
              <button onClick={() => setArchiveOpen(true)} className="btn-glass">
                {client.is_active ? "Archive Client" : "Reactivate Client"}
              </button>
              <button onClick={() => setDeleteOpen(true)} className="btn-danger">Delete Client</button>
            </div>
          </GlassCard>

          {/* Activity */}
          <GlassCard>
            <p className="eyebrow mb-4">Recent Activity</p>
            {activity.length === 0 ? (
              <p className="text-[var(--muted)] text-sm py-4">No activity yet.</p>
            ) : (
              <div className="flex flex-col">
                {activity.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-3 border-t border-[var(--line)] first:border-t-0">
                    <p className="text-sm text-[var(--fg)]">{a.action.replace(/_/g, " ")}</p>
                    <p className="text-[11px] text-[var(--muted)]">{timeAgo(a.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {activeTab === "projects" && (
        <GlassCard padding="none">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
            <p className="font-semibold">Projects ({projects.length})</p>
            <Link href={`/admin/projects/new?client=${client.id}`} className="btn-accent text-xs py-2 px-4">+ New Project</Link>
          </div>
          {projects.length === 0 ? (
            <p className="px-6 py-12 text-center text-[var(--muted)] text-sm">No projects yet.</p>
          ) : (
            projects.map((p) => {
              const progress = Math.round(((allStatuses.indexOf(p.status) + 1) / allStatuses.length) * 100);
              return (
                <Link key={p.id} href={`/admin/projects/${p.id}`}
                  className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)] hover:bg-[var(--bg-alt)] transition-colors group">
                  <div>
                    <p className="font-medium group-hover:text-[var(--accent)] transition-colors">{p.title}</p>
                    <p className="text-[var(--muted)] text-xs mt-0.5">{timeAgo(p.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-20 hidden sm:block"><ProgressBar value={progress} /></div>
                    <StatusBadge status={p.status} />
                  </div>
                </Link>
              );
            })
          )}
        </GlassCard>
      )}

      {activeTab === "invoices" && (
        <GlassCard padding="none">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
            <p className="font-semibold">Invoices ({invoices.length})</p>
            <Link href={`/admin/invoices/new?client=${client.id}`} className="btn-accent text-xs py-2 px-4">+ New Invoice</Link>
          </div>
          {invoices.length === 0 ? (
            <p className="px-6 py-12 text-center text-[var(--muted)] text-sm">No invoices yet.</p>
          ) : (
            invoices.map((inv) => (
              <Link key={inv.id} href={`/admin/invoices/${inv.id}`}
                className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)] hover:bg-[var(--bg-alt)] transition-colors group">
                <div>
                  <p className="font-medium group-hover:text-[var(--accent)] transition-colors">{inv.invoice_number}</p>
                  <p className="text-[var(--muted)] text-xs mt-0.5">
                    {inv.due_date ? `Due ${new Date(inv.due_date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}` : "No due date"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-mono text-sm">{formatINR(Number(inv.total))}</p>
                  <StatusBadge status={inv.status} />
                </div>
              </Link>
            ))
          )}
        </GlassCard>
      )}

      {activeTab === "contracts" && (
        <ContractsTab
          contracts={contracts}
          clientId={client.id}
          clientName={client.full_name || "Client"}
          clientCompany={client.company || ""}
          projects={projects}
        />
      )}

      {activeTab === "documents" && (
        <GlassCard padding="none">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
            <p className="font-semibold">Documents ({documents.length})</p>
            <Link href="/admin/documents" className="btn-accent text-xs py-2 px-4">+ Upload</Link>
          </div>
          {documents.length === 0 ? (
            <p className="px-6 py-12 text-center text-[var(--muted)] text-sm">No documents yet.</p>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
                <div>
                  <p className="font-medium text-sm">{doc.name}</p>
                  <p className="text-[var(--muted)] text-xs mt-0.5">
                    {doc.category.replace(/_/g, " ")}
                    {doc.projects?.title && ` · ${doc.projects.title}`}
                  </p>
                </div>
                <a href={doc.file_url} target="_blank" rel="noreferrer" className="ui-label text-[var(--accent)]">Download</a>
              </div>
            ))
          )}
        </GlassCard>
      )}

      {activeTab === "credentials" && (
        <GlassCard padding="none">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
            <p className="font-semibold">Credentials ({credentials.length})</p>
            <Link href="/admin/credentials" className="btn-accent text-xs py-2 px-4">+ Add</Link>
          </div>
          {credentials.length === 0 ? (
            <p className="px-6 py-12 text-center text-[var(--muted)] text-sm">No credentials yet.</p>
          ) : (
            credentials.map((cred) => (
              <div key={cred.id} className="px-6 py-4 border-b border-[var(--line)]">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium">{cred.service_name}</p>
                  {cred.projects?.title && <p className="text-[var(--muted)] text-xs">{cred.projects.title}</p>}
                </div>
                <div className="flex items-center gap-6 text-sm text-[var(--muted)]">
                  {cred.url && <a href={cred.url} target="_blank" rel="noreferrer" className="text-[var(--accent)] truncate max-w-[200px]">{cred.url}</a>}
                  {cred.username && <span className="font-mono">{cred.username}</span>}
                  {cred.password_encrypted && <span className="font-mono">••••••••</span>}
                </div>
              </div>
            ))
          )}
        </GlassCard>
      )}

      {/* Archive modal */}
      <ConfirmModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={handleArchive}
        variant="simple"
        title={client.is_active ? "Archive this client" : "Reactivate this client"}
        description={client.is_active ? "They won't be able to log in. You can reactivate later." : "They'll be able to log in again."}
        confirmText={client.is_active ? "Archive" : "Reactivate"}
        loading={archiving}
      />

      {/* Permanent delete modal */}
      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handlePermanentDelete}
        variant="nuclear"
        title="Permanently delete client"
        description={`This will remove ${client.full_name || "this client"} and ALL related data. This cannot be undone.`}
        typeToConfirm={`Delete ${client.full_name || "client"}`}
        confirmText="Delete Forever"
        loading={deleting}
        items={[
          `${counts.projects} project${counts.projects !== 1 ? "s" : ""} with all deliverables`,
          `${counts.invoices} invoice${counts.invoices !== 1 ? "s" : ""} with payment records`,
          `${counts.contracts} contract${counts.contracts !== 1 ? "s" : ""}`,
          `${counts.documents} document${counts.documents !== 1 ? "s" : ""}`,
          `${counts.credentials} credential${counts.credentials !== 1 ? "s" : ""}`,
          "All messages and activity logs",
        ]}
      />
    </>
  );
}

function ContractsTab({ contracts, clientId, clientName, clientCompany, projects }: {
  contracts: Array<{ id: string; title: string; status: string; created_at: string; signed_at: string | null }>;
  clientId: string; clientName: string; clientCompany: string;
  projects: Array<{ id: string; title: string }>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<Record<string, unknown> | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const openPreview = async (id: string) => {
    setPreviewId(id);
    setLoadingPreview(true);
    try {
      const res = await fetch(`/api/contracts/${id}`);
      const data = await res.json();
      if (data.contract) setPreviewData(data.contract);
    } catch { /* ignore */ }
    setLoadingPreview(false);
  };

  return (
    <>
      {/* Preview modal */}
      {previewId && (
        <div className="fixed inset-0 z-50 bg-black/70 overflow-y-auto">
          <div className="min-h-screen py-8 px-4">
            <div className="max-w-[900px] mx-auto bg-[var(--bg)] rounded-2xl border border-[var(--line)] overflow-hidden">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur-xl">
                <p className="text-xs font-mono text-[var(--muted)]">Contract Preview</p>
                <div className="flex items-center gap-3">
                  <a href={`/api/contracts/${previewId}/pdf`} target="_blank" rel="noreferrer"
                    className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">PDF ↓</a>
                  <button onClick={() => { setPreviewId(null); setPreviewData(null); }}
                    className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors">✕</button>
                </div>
              </div>
              {loadingPreview ? (
                <div className="p-12 text-center"><p className="text-[var(--muted)]">Loading...</p></div>
              ) : previewData ? (
                <ContractPreviewContent
                  contract={previewData}
                  clientName={clientName}
                  clientCompany={clientCompany}
                />
              ) : (
                <div className="p-12 text-center"><p className="text-[var(--muted)]">Failed to load contract.</p></div>
              )}
            </div>
          </div>
        </div>
      )}

      {showForm ? (
        <ContractForm
          clientId={clientId}
          clientName={clientName}
          clientCompany={clientCompany}
          projects={projects}
          onClose={() => setShowForm(false)}
        />
      ) : (
        <GlassCard padding="none">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
            <p className="font-semibold">Contracts ({contracts.length})</p>
            <button onClick={() => setShowForm(true)} className="btn-accent text-xs py-2 px-4">+ New Contract</button>
          </div>
          {contracts.length === 0 ? (
            <p className="px-6 py-12 text-center text-[var(--muted)] text-sm">No contracts yet.</p>
          ) : (
            contracts.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-[var(--muted)] text-xs mt-0.5">
                    {c.signed_at ? `Signed ${new Date(c.signed_at).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}` : timeAgo(c.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => openPreview(c.id)}
                    className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors">Preview</button>
                  <a href={`/api/contracts/${c.id}/pdf`} target="_blank" rel="noreferrer"
                    className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">PDF</a>
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))
          )}
        </GlassCard>
      )}
    </>
  );
}


function ContractPreviewContent({ contract, clientName, clientCompany }: {
  contract: Record<string, unknown>;
  clientName: string;
  clientCompany: string;
}) {
  const title = (contract.title as string) || "Service Agreement";
  const content = (contract.content as string) || "";
  const contractData = (contract.contract_data || {}) as Record<string, unknown>;
  const createdAt = (contract.created_at as string) || new Date().toISOString();
  const signedAt = contract.signed_at as string | null;
  const signerName = contract.signer_name as string | null;
  const today = new Date(createdAt).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" });

  const d = contractData;
  const hasStructured = !!(d.scope || (Array.isArray(d.deliverables) && (d.deliverables as string[]).length > 0) || d.total);

  return (
    <div className="text-[var(--fg)]">
      {/* Cover */}
      <div className="min-h-[40vh] flex flex-col items-center justify-center text-center px-8 py-12">
        <p className="text-[10px] font-mono uppercase tracking-[0.4em] mb-4" style={{ color: ACCENT }}>Service Agreement</p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight leading-[1.05] mb-4">{title}</h1>
        <div className="w-12 h-[2px] mb-4" style={{ background: ACCENT }} />
        <p className="text-[var(--muted)]">Prepared for <strong className="text-[var(--fg)]">{clientName}</strong></p>
        {clientCompany && <p className="text-[var(--muted)] text-sm mt-1">{clientCompany}</p>}
        <p className="text-[10px] font-mono text-[var(--muted)] mt-4">{today}</p>
      </div>

      {/* Parties */}
      <div className="px-8 py-8">
        <div className="max-w-[680px] mx-auto grid grid-cols-2 gap-5">
          <div className="p-5 rounded-xl border border-[var(--line)]">
            <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-3">Provider</p>
            <p className="font-bold">Elif Studio</p>
            <p className="text-[var(--muted)] text-xs mt-1">info@elifstudio.in</p>
          </div>
          <div className="p-5 rounded-xl border border-[var(--line)]">
            <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-3">Client</p>
            <p className="font-bold">{clientName}</p>
            {clientCompany && <p className="text-[var(--muted)] text-xs mt-1">{clientCompany}</p>}
          </div>
        </div>
      </div>

      {/* Content */}
      {content && (
        <div className="px-8 py-8">
          <div className="max-w-[680px] mx-auto">
            <div className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">{content}</div>
          </div>
        </div>
      )}

      {/* Structured data sections */}
      {hasStructured && (
        <div className="px-8 py-8">
          <div className="max-w-[680px] mx-auto space-y-8">
            {typeof d.scope === "string" && (
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: ACCENT }}>Scope of Work</p>
                <div className="p-5 rounded-xl border border-[var(--line)]">
                  <p className="text-[var(--muted)] text-sm leading-relaxed">{d.scope as string}</p>
                </div>
              </div>
            )}
            {Array.isArray(d.deliverables) && (d.deliverables as string[]).length > 0 && (
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.3em] mb-3" style={{ color: ACCENT }}>Deliverables</p>
                <div className="grid grid-cols-2 gap-x-6">
                  {(d.deliverables as string[]).map((item, i) => (
                    <div key={i} className="flex items-center gap-3 py-2.5 border-b border-[var(--line)]">
                      <span className="text-[9px]" style={{ color: ACCENT }}>●</span>
                      <span className="text-sm text-[var(--muted)]">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {typeof d.total === "number" && (
              <div className="p-6 rounded-xl text-center border-2" style={{ borderColor: `${ACCENT}35`, background: `${ACCENT}04` }}>
                <p className="text-[8px] font-mono uppercase tracking-[0.3em] mb-2" style={{ color: ACCENT }}>Total Investment</p>
                <p className="text-3xl font-bold">₹{(d.total as number).toLocaleString("en-IN")}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Signature */}
      <div className="px-8 py-8">
        <div className="max-w-[680px] mx-auto p-6 rounded-xl border border-[var(--line)]">
          <p className="font-bold mb-6">Execution</p>
          <div className="grid grid-cols-2 gap-10">
            <div>
              <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-4">Provider</p>
              <div className="h-12 border-b-2 border-[var(--line)] mb-2 flex items-end pb-1">
                <p className="text-lg italic font-semibold" style={{ color: ACCENT }}>Elif Studio</p>
              </div>
              <p className="text-sm font-semibold">Elif Studio</p>
              <p className="text-[var(--muted)] text-xs mt-0.5 font-mono">{today}</p>
            </div>
            <div>
              <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)] mb-4">Client</p>
              <div className="h-12 border-b-2 border-[var(--line)] mb-2 flex items-end pb-1">
                {signerName && <p className="text-lg italic font-semibold" style={{ color: ACCENT }}>{signerName}</p>}
              </div>
              <p className="text-sm font-semibold">{clientName}</p>
              <p className="text-[var(--muted)] text-xs mt-0.5 font-mono">
                {signedAt ? new Date(signedAt).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric" }) : "Awaiting signature"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="py-8 text-center">
        <p className="text-[8px] font-mono uppercase tracking-[0.2em] text-[var(--muted)]">
          Elif Studio · elifstudio.in · Confidential
        </p>
      </div>
    </div>
  );
}

const ACCENT = "#7c3aed";
