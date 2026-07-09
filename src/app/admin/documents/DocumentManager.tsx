"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

type Document = {
  id: string;
  name: string;
  file_url: string;
  file_size: number | null;
  category: string;
  client_id: string;
  project_id: string | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
  projects: { title: string } | null;
};

type Client = { id: string; full_name: string | null };
type Project = { id: string; title: string; client_id: string | null };

const categories = [
  { value: "onboarding", label: "Onboarding" },
  { value: "brand_assets", label: "Brand Assets" },
  { value: "deliverable", label: "Deliverable" },
  { value: "handover", label: "Handover" },
  { value: "general", label: "General" },
];

type Props = {
  documents: Document[];
  clients: Client[];
  projects: Project[];
};

export default function DocumentManager({ documents, clients, projects }: Props) {
  const [showUpload, setShowUpload] = useState(false);
  const [filterClient, setFilterClient] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [searchText, setSearchText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  // Upload form state
  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState("general");

  const router = useRouter();

  const filteredProjects = clientId
    ? projects.filter((p) => p.client_id === clientId)
    : projects;

  const filtered = documents.filter((d) => {
    if (filterClient && d.client_id !== filterClient) return false;
    if (filterCategory && d.category !== filterCategory) return false;
    if (searchText && !d.name.toLowerCase().includes(searchText.toLowerCase())) return false;
    return true;
  });

  const handleUpload = async () => {
    if (!file || !clientId) {
      setError("File and client are required");
      return;
    }
    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("client_id", clientId);
    formData.append("name", docName || file.name);
    formData.append("category", category);
    if (projectId) formData.append("project_id", projectId);

    const res = await fetch("/api/documents", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Upload failed");
      setUploading(false);
      return;
    }

    // Reset
    setFile(null);
    setDocName("");
    setClientId("");
    setProjectId("");
    setCategory("general");
    setShowUpload(false);
    setUploading(false);
    router.refresh();
  };

  const handleDelete = async (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeletingDoc(true);
    await fetch("/api/documents", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deleteTarget.id }),
    });
    setDeletingDoc(false);
    setDeleteTarget(null);
    router.refresh();
  };

  function formatSize(bytes: number | null) {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <>
      {/* Actions bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <button
          onClick={() => setShowUpload(!showUpload)}
          className="btn-accent"
        >
          {showUpload ? "Cancel" : "+ Upload Document"}
        </button>
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search by name..."
          className="glass-input flex-1"
        />
        <select
          value={filterClient}
          onChange={(e) => setFilterClient(e.target.value)}
          className="glass-select"
        >
          <option value="">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name || "Unnamed"}
            </option>
          ))}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="glass-select"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Upload form */}
      {showUpload && (
        <div className="glass-card p-6 mb-8">
          <p className="eyebrow mb-4">Upload Document</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="doc-file" className="eyebrow block mb-2">
                File
              </label>
              <input
                id="doc-file"
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  if (f && !docName) setDocName(f.name);
                }}
                className="w-full text-sm text-[var(--muted)] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border file:border-[var(--line)] file:text-sm file:bg-transparent file:text-[var(--fg)] hover:file:bg-[var(--bg-alt)] file:cursor-pointer file:transition-colors"
              />
            </div>
            <div>
              <label htmlFor="doc-name" className="eyebrow block mb-2">
                Display Name
              </label>
              <input
                id="doc-name"
                type="text"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g. Brand Guidelines.pdf"
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="doc-client" className="eyebrow block mb-2">
                Client
              </label>
              <select
                id="doc-client"
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  setProjectId("");
                }}
                className="glass-select w-full"
              >
                <option value="">Select client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name || "Unnamed"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-project" className="eyebrow block mb-2">
                Project (optional)
              </label>
              <select
                id="doc-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="glass-select w-full"
              >
                <option value="">No project</option>
                {filteredProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="doc-cat" className="eyebrow block mb-2">
                Category
              </label>
              <select
                id="doc-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-select w-full"
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="btn-accent disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      )}

      {/* Document list */}
      <div>
        {filtered.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-4">▤</p>
            <p className="text-[var(--fg)] font-semibold mb-2">
              {filterClient || filterCategory
                ? "No documents match your filters"
                : "No documents yet"}
            </p>
            <p className="text-[var(--muted)] text-sm">
              Upload documents to share with clients.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {filtered.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(i, 20) * 0.03, ease: "easeOut" }}
                className="flex items-center justify-between py-4 border-t border-[var(--line)]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium truncate">{doc.name}</span>
                    <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] bg-[var(--bg-alt)] px-2 py-0.5 rounded shrink-0">
                      {doc.category.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="ui-label text-[var(--muted)]">
                      {doc.profiles?.full_name || "Unknown"}
                    </span>
                    {doc.projects?.title && (
                      <span className="ui-label text-[var(--muted)]">
                        · {doc.projects.title}
                      </span>
                    )}
                    {doc.file_size && (
                      <span className="ui-label text-[var(--muted)]">
                        · {formatSize(doc.file_size)}
                      </span>
                    )}
                    <span className="ui-label text-[var(--muted)]">
                      ·{" "}
                      {new Date(doc.created_at).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 ml-4 shrink-0">
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
                  >
                    Download
                  </a>
                  <button
                    onClick={() => handleDelete(doc.id, doc.name)}
                    className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors"
                    aria-label="Delete document"
                  >
                    ✕
                  </button>
                </div>
              </motion.div>
            ))}
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete ${deleteTarget?.name || "document"}`}
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deletingDoc}
      />
    </>
  );
}
