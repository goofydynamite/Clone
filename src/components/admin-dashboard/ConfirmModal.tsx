"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  variant?: "simple" | "danger" | "nuclear";
  title: string;
  description: string;
  confirmText?: string;
  typeToConfirm?: string;
  loading?: boolean;
  items?: string[];
}

export default function ConfirmModal({
  open, onClose, onConfirm, variant = "simple",
  title, description, confirmText = "Delete",
  typeToConfirm, loading = false, items,
}: ConfirmModalProps) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (open) setTyped("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, loading, onClose]);

  const canConfirm = variant === "nuclear" ? typed === typeToConfirm : true;
  const isNuclear = variant === "nuclear";
  const isDanger = variant === "danger" || isNuclear;

  const handleConfirm = () => {
    if (!canConfirm || loading) return;
    onConfirm();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !loading && onClose()}
          />
          <div className="flex items-center justify-center min-h-full p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              className={`relative glass-card w-full max-w-md p-6 ${isNuclear ? "border-red-500/20" : ""}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
                isDanger ? "bg-red-500/10 text-red-400" : "bg-[var(--bg-alt)] text-[var(--muted)]"
              }`}>
                {isDanger ? <AlertTriangle size={20} /> : <Trash2 size={18} />}
              </div>

              <h3 className="text-lg font-bold text-[var(--fg)] mb-2">{title}</h3>
              <p className="text-[var(--muted)] text-sm leading-relaxed mb-4">{description}</p>

              {items && items.length > 0 && (
                <div className="mb-4 p-3 rounded-lg bg-[var(--bg-alt)] space-y-1">
                  {items.map((item, i) => (
                    <p key={i} className="text-sm text-[var(--muted)]">• {item}</p>
                  ))}
                </div>
              )}

              {isNuclear && typeToConfirm && (
                <div className="mb-4">
                  <p className="text-xs text-[var(--muted)] mb-2">
                    Type <strong className="text-[var(--fg)]">{typeToConfirm}</strong> to confirm:
                  </p>
                  <input
                    type="text"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    className="glass-input w-full text-sm"
                    placeholder={typeToConfirm}
                    autoFocus
                    disabled={loading}
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 mt-6">
                <button onClick={() => !loading && onClose()} disabled={loading} className="btn-glass py-2.5 px-5 text-sm disabled:opacity-50">
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={!canConfirm || loading}
                  className="py-2.5 px-5 rounded-[10px] text-sm font-mono uppercase tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                >
                  {loading ? "Deleting..." : confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
