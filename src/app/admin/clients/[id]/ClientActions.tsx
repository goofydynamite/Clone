"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

type Props = {
  clientId: string;
  isActive: boolean;
};

export default function ClientActions({ clientId, isActive }: Props) {
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();

  const executeToggleArchive = async () => {
    setLoading(true);

    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ is_active: !isActive })
      .eq("id", clientId);

    setLoading(false);
    setConfirmOpen(false);
    router.refresh();
  };

  return (
    <>
      <button
        onClick={() => setConfirmOpen(true)}
        disabled={loading}
        className={`ui-label px-4 py-2 rounded-lg transition-colors disabled:opacity-50 ${
          isActive
            ? "text-[var(--muted)] hover:text-red-400"
            : "border border-green-500/30 text-green-400 hover:bg-green-500/10"
        }`}
      >
        {loading
          ? "..."
          : isActive
            ? "Archive"
            : "Reactivate"}
      </button>
      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeToggleArchive}
        variant="simple"
        title={isActive ? "Archive this client" : "Reactivate this client"}
        description={isActive ? "This client will be archived and hidden from active lists." : "This client will be reactivated and visible again."}
        confirmText={isActive ? "Archive" : "Reactivate"}
        loading={loading}
      />
    </>
  );
}
