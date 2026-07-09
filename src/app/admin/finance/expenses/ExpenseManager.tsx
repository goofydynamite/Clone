"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";
import { formatINR } from "@/lib/format";

type Expense = {
  id: string;
  description: string;
  amount: number;
  currency: string;
  category: string;
  date: string;
  receipt_url: string | null;
  project_id: string | null;
  created_at: string;
  projects: { title: string } | null;
};

type Project = {
  id: string;
  title: string;
};

const categories = [
  "hosting",
  "tools",
  "subscriptions",
  "subcontractor",
  "stock",
  "other",
  "general",
];

export default function ExpenseManager({
  expenses,
  projects,
}: {
  expenses: Expense[];
  projects: Project[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [category, setCategory] = useState("general");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [projectId, setProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deletingExpense, setDeletingExpense] = useState(false);
  const router = useRouter();

  const handleAdd = async () => {
    if (!description.trim() || !amount) {
      setError("Description and amount are required");
      return;
    }
    setSaving(true);
    setError("");

    const supabase = createClient();
    const { error: dbError } = await supabase.from("expenses").insert({
      description: description.trim(),
      amount: Number(amount),
      category,
      date,
      project_id: projectId || null,
    });

    if (dbError) {
      setError(dbError.message);
      setSaving(false);
      return;
    }

    // Reset form
    setDescription("");
    setAmount("");
    setCategory("general");
    setProjectId("");
    setShowForm(false);
    setSaving(false);
    router.refresh();
  };

  const handleDelete = async (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeletingExpense(true);
    const supabase = createClient();
    await supabase.from("expenses").delete().eq("id", deleteTarget.id);
    setDeletingExpense(false);
    setDeleteTarget(null);
    router.refresh();
  };

  return (
    <>
      {/* Add button / form */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="btn-accent mb-8"
        >
          + Add Expense
        </button>
      ) : (
        <div className="glass-card p-6 mb-8">
          <p className="eyebrow mb-4">New Expense</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label htmlFor="exp-desc" className="eyebrow block mb-2">
                Description
              </label>
              <input
                id="exp-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Netlify hosting"
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="exp-amount" className="eyebrow block mb-2">
                Amount (₹)
              </label>
              <input
                id="exp-amount"
                type="number"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value ? parseFloat(e.target.value) : "")
                }
                min={0}
                placeholder="0"
                className="glass-input w-full"
              />
            </div>
            <div>
              <label htmlFor="exp-cat" className="eyebrow block mb-2">
                Category
              </label>
              <select
                id="exp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-select w-full"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1).replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="exp-date" className="eyebrow block mb-2">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="glass-select w-full"
              />
            </div>
            <div>
              <label htmlFor="exp-project" className="eyebrow block mb-2">
                Project (optional)
              </label>
              <select
                id="exp-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="glass-select w-full"
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

          <div className="flex gap-3">
            <button
              onClick={handleAdd}
              disabled={saving}
              className="btn-accent disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add Expense"}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="ui-label text-[var(--muted)] hover:text-[var(--fg)] px-5 py-3 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Expense list */}
      <div>
        {expenses.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-4xl mb-4">◇</p>
            <p className="text-[var(--fg)] font-semibold mb-2">
              No expenses recorded
            </p>
            <p className="text-[var(--muted)] text-sm">
              Track your business expenses here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            <AnimatePresence initial={false}>
              {expenses.map((exp, i) => (
                <motion.div
                  key={exp.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.02 }}
                  className="flex items-center justify-between py-4 border-t border-[var(--line)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium">{exp.description}</span>
                      <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--muted)] bg-[var(--bg-alt)] px-2 py-0.5 rounded">
                        {exp.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {exp.projects?.title && (
                        <span className="ui-label text-[var(--muted)]">
                          {exp.projects.title}
                        </span>
                      )}
                      <span className="ui-label text-[var(--muted)]">
                        {new Date(exp.date).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 ml-4">
                    <span className="font-mono">{formatINR(Number(exp.amount))}</span>
                    <button
                      onClick={() => handleDelete(exp.id, exp.description)}
                      className="ui-label text-[var(--muted)] hover:text-red-400 transition-colors"
                      aria-label="Delete expense"
                    >
                      ✕
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            <div className="border-t border-[var(--line)]" />
          </div>
        )}
      </div>
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
        variant="simple"
        title={`Delete ${deleteTarget?.name || "expense"}`}
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deletingExpense}
      />
    </>
  );
}
