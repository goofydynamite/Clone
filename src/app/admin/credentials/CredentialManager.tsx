"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

type Credential = {
  id: string;
  service_name: string;
  url: string | null;
  username: string | null;
  password_encrypted: string | null;
  notes: string | null;
  client_id: string;
  project_id: string | null;
  updated_at: string;
  profiles: { full_name: string | null } | null;
  projects: { title: string } | null;
};

type Client = { id: string; full_name: string | null };
type Project = { id: string; title: string; client_id: string | null };

type Props = {
  credentials: Credential[];
  clients: Client[];
  projects: Project[];
};

const emptyForm = {
  service_name: "",
  url: "",
  username: "",
  password: "",
  notes: "",
  client_id: "",
  project_id: "",
};

export default function CredentialManager({ credentials, clients, projects }: Props) {
  const [filterClient, setFilterClient] = useState("");
  const [searchText, setSearchText] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deletingCred, setDeletingCred] = useState(false);
  const router = useRouter();

  const filteredProjects = form.client_id
    ? projects.filter((p) => p.client_id === form.client_id)
    : projects;

  const filtered = filterClient
    ? credentials.filter((c) => c.client_id === filterClient)
    : credentials;

  const searchFiltered = searchText
    ? filtered.filter((c) =>
        c.service_name.toLowerCase().includes(searchText.toLowerCase()) ||
        (c.url || "").toLowerCase().includes(searchText.toLowerCase()) ||
        (c.username || "").toLowerCase().includes(searchText.toLowerCase())
      )
    : filtered;

  // Group by client
  const grouped = searchFiltered.reduce<Record<string, Credential[]>>((acc, cred) => {
    const key = cred.profiles?.full_name || "Unknown";
    if (!acc[key]) acc[key] = [];
    acc[key].push(cred);
    return acc;
  }, {});

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
  };

  const openEdit = (cred: Credential) => {
    setEditingId(cred.id);
    setForm({
      service_name: cred.service_name,
      url: cred.url || "",
      username: cred.username || "",
      password: cred.password_encrypted || "",
      notes: cred.notes || "",
      client_id: cred.client_id,
      project_id: cred.project_id || "",
    });
    setShowForm(true);
    setError("");
  };

  const handleSave = async () => {
    if (!form.client_id || !form.service_name) {
      setError("Client and service name are required");
      return;
    }
    setSaving(true);
    setError("");

    const payload = {
      ...(editingId ? { id: editingId } : {}),
      client_id: form.client_id,
      project_id: form.project_id || null,
      service_name: form.service_name,
      url: form.url,
      username: form.username,
      password: form.password,
      notes: form.notes,
    };

    const res = await fetch("/api/credentials", {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to save");
      setSaving(false);
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setSaving(false);
    router.refresh();
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeletingCred(true);
    await fetch("/api/credentials", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: deleteTarget.id }),
    });
    setDeletingCred(false);
    setDeleteTarget(null);
    router.refresh();
  };

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <>
      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <button
          onClick={showForm ? () => setShowForm(false) : openAdd}
          className="btn-accent"
        >
          {showForm ? "Cancel" : "+ Add Credential"}
        </button>
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search by service, URL, or username..."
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
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="glass-card p-6 mb-8">
          <p className="eyebrow mb-4">
            {editingId ? "Edit Credential" : "New Credential"}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="cred-client" className="eyebrow block mb-2">Client</label>
              <select
                id="cred-client"
                value={form.client_id}
                onChange={(e) => {
                  updateForm("client_id", e.target.value);
                  updateForm("project_id", "");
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
              <label htmlFor="cred-project" className="eyebrow block mb-2">Project (optional)</label>
              <select
                id="cred-project"
                value={form.project_id}
                onChange={(e) => updateForm("project_id", e.target.value)}
                className="glass-select w-full"
              >
                <option value="">No project</option>
                {filteredProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cred-service" className="eyebrow block mb-2">Service Name</label>
              <input
                id="cred-service"
                type="text"
                value={form.service_name}
                onChange={(e) => updateForm("service_name", e.target.value)}
                placeholder="e.g. Netlify, GoDaddy, Google Analytics"
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="cred-url" className="eyebrow block mb-2">URL</label>
              <input
                id="cred-url"
                type="url"
                value={form.url}
                onChange={(e) => updateForm("url", e.target.value)}
                placeholder="https://..."
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="cred-user" className="eyebrow block mb-2">Username / Email</label>
              <input
                id="cred-user"
                type="text"
                value={form.username}
                onChange={(e) => updateForm("username", e.target.value)}
                placeholder="user@example.com"
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="cred-pass" className="eyebrow block mb-2">Password</label>
              <input
                id="cred-pass"
                type="text"
                value={form.password}
                onChange={(e) => updateForm("password", e.target.value)}
                placeholder="••••••••"
                className="glass-input w-full"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="cred-notes" className="eyebrow block mb-2">Notes (optional)</label>
              <textarea
                id="cred-notes"
                value={form.notes}
                onChange={(e) => updateForm("notes", e.target.value)}
                rows={2}
                placeholder="Any additional notes..."
                className="glass-input w-full resize-none"
              />
            </div>
          </div>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-accent disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Update" : "Add Credential"}
            </button>
            <button
              onClick={() => { setShowForm(false); setEditingId(null); }}
              className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-5 py-3 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Credential list grouped by client */}
      <div>
        {searchFiltered.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-4">◎</p>
            <p className="text-[var(--fg)] font-semibold mb-2">
              {filterClient ? "No credentials for this client" : "No credentials yet"}
            </p>
            <p className="text-[var(--muted)] text-sm">
              Add credentials to share securely with clients.
            </p>
          </div>
        ) : (
          Object.entries(grouped).map(([clientName, creds]) => (
            <div key={clientName} className="mb-8">
              <p className="eyebrow mb-4">{clientName}</p>
              <div className="flex flex-col gap-3">
                {creds.map((cred, i) => (
                  <motion.div
                    key={cred.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.04, ease: "easeOut" }}
                    className="glass-card p-5"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold">{cred.service_name}</h3>
                        {cred.projects?.title && (
                          <p className="ui-label text-[var(--muted)] mt-0.5">
                            {cred.projects.title}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(cred)}
                          className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(cred.id, cred.service_name)}
                          className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                      {cred.url && (
                        <div>
                          <p className="eyebrow mb-1">URL</p>
                          <a
                            href={cred.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--accent)] hover:underline truncate block"
                          >
                            {cred.url}
                          </a>
                        </div>
                      )}
                      {cred.username && (
                        <div>
                          <p className="eyebrow mb-1">Username</p>
                          <p className="font-mono">{cred.username}</p>
                        </div>
                      )}
                      {cred.password_encrypted && (
                        <div>
                          <p className="eyebrow mb-1">Password</p>
                          <PasswordField value={cred.password_encrypted} />
                        </div>
                      )}
                    </div>

                    {cred.notes && (
                      <div className="mt-3 pt-3 border-t border-[var(--line)]">
                        <p className="text-sm text-[var(--muted)]">{cred.notes}</p>
                      </div>
                    )}

                    <p className="ui-label text-[var(--muted)] mt-3">
                      Updated{" "}
                      {new Date(cred.updated_at).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete ${deleteTarget?.name || "credential"}`}
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deletingCred}
      />
    </>
  );
}

function PasswordField({ value }: { value: string }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="font-mono">{show ? value : "••••••••"}</span>
      <button
        onClick={() => setShow(!show)}
        className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
      >
        {show ? "Hide" : "Show"}
      </button>
      <button
        onClick={copy}
        className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
      >
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </div>
  );
}
