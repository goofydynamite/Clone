"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BulkReadButton({ unreadIds }: { unreadIds: string[] }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (unreadIds.length === 0) return null;

  const handleBulkRead = async () => {
    setLoading(true);
    await fetch("/api/submissions/bulk-read", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: unreadIds }),
    });
    setLoading(false);
    router.refresh();
  };

  return (
    <button
      onClick={handleBulkRead}
      disabled={loading}
      className="btn-glass disabled:opacity-50"
    >
      {loading ? "Marking..." : `Mark All Read (${unreadIds.length})`}
    </button>
  );
}
