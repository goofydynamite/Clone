"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

export default function DeleteButton({ id }: { id: string }) {
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();

  const executeDelete = async () => {
    setDeleting(true);
    await fetch(`/api/submissions/${id}`, { method: "DELETE" });
    setDeleting(false);
    setConfirmOpen(false);
    router.refresh();
  };

  return (
    <>
      <button
        onClick={() => setConfirmOpen(true)}
        disabled={deleting}
        className="text-[var(--muted)] hover:text-red-400 transition-colors disabled:opacity-50"
        aria-label="Delete submission"
      >
        <Trash2 size={14} />
      </button>
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeDelete}
        variant="simple"
        title="Delete submission"
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={deleting}
      />
    </>
  );
}
