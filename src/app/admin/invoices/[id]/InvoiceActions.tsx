"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

type InvoiceData = {
  client_id: string;
  project_id: string | null;
  line_items: { description: string; quantity: number; rate: number; amount: number }[];
  tax_percent: number;
  discount: number;
  due_date: string;
  notes: string;
  status: string;
  invoice_number?: string;
};

type Props = {
  invoiceId: string;
  status: string;
  invoiceData: InvoiceData;
};

export default function InvoiceActions({ invoiceId, status, invoiceData }: Props) {
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSend = async () => {
    setLoading("send");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/send`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to send");
      } else {
        router.refresh();
      }
    } catch {
      setError("Something went wrong");
    }
    setLoading("");
  };

  const handleMarkPaid = async () => {
    setLoading("paid");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "paid",
          line_items: invoiceData.line_items,
          tax_percent: invoiceData.tax_percent,
          discount: invoiceData.discount,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to update");
      } else {
        router.refresh();
      }
    } catch {
      setError("Something went wrong");
    }
    setLoading("");
  };

  const handleMarkPartial = async () => {
    setLoading("partial");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "partial",
          line_items: invoiceData.line_items,
          tax_percent: invoiceData.tax_percent,
          discount: invoiceData.discount,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to update");
      } else {
        router.refresh();
      }
    } catch {
      setError("Something went wrong");
    }
    setLoading("");
  };

  const handleMarkOverdue = async () => {
    setLoading("overdue");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "overdue",
          line_items: invoiceData.line_items,
          tax_percent: invoiceData.tax_percent,
          discount: invoiceData.discount,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to update");
      } else {
        router.refresh();
      }
    } catch {
      setError("Something went wrong");
    }
    setLoading("");
  };

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const executeDelete = async () => {
    setLoading("delete");
    setError("");
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to delete");
        setLoading("");
        setDeleteConfirmOpen(false);
      } else {
        setDeleteConfirmOpen(false);
        router.push("/admin/invoices");
        router.refresh();
      }
    } catch {
      setError("Something went wrong");
      setLoading("");
      setDeleteConfirmOpen(false);
    }
  };

  return (
    <div>
      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      <div className="flex flex-wrap gap-3">
        {/* Edit — only for draft/sent */}
        {(status === "draft" || status === "sent") && (
          <Link
            href={`/admin/invoices/${invoiceId}/edit`}
            className="btn-glass"
          >
            Edit Invoice
          </Link>
        )}

        {/* Send — only for draft */}
        {status === "draft" && (
          <button
            onClick={handleSend}
            disabled={!!loading}
            className="btn-accent disabled:opacity-50"
          >
            {loading === "send" ? "Sending..." : "Send to Client →"}
          </button>
        )}

        {/* Mark as paid — for sent/overdue */}
        {(status === "sent" || status === "overdue" || status === "partial") && (
          <button
            onClick={handleMarkPaid}
            disabled={!!loading}
            className="ui-label border border-green-500/30 text-green-400 px-5 py-3 rounded-lg hover:bg-green-500/10 transition-colors disabled:opacity-50"
          >
            {loading === "paid" ? "Updating..." : "Mark as Paid"}
          </button>
        )}

        {/* Mark as partial — for sent/overdue */}
        {(status === "sent" || status === "overdue") && (
          <button
            onClick={handleMarkPartial}
            disabled={!!loading}
            className="ui-label border border-orange-500/30 text-orange-400 px-5 py-3 rounded-lg hover:bg-orange-500/10 transition-colors disabled:opacity-50"
          >
            {loading === "partial" ? "Updating..." : "Mark Partial"}
          </button>
        )}

        {/* Mark as overdue — for sent */}
        {status === "sent" && (
          <button
            onClick={handleMarkOverdue}
            disabled={!!loading}
            className="btn-danger disabled:opacity-50"
          >
            {loading === "overdue" ? "Updating..." : "Mark Overdue"}
          </button>
        )}

        {/* Delete — for draft only */}
        {status === "draft" && (
          <button
            onClick={() => setDeleteConfirmOpen(true)}
            disabled={!!loading}
            className="ui-label text-red-400 hover:text-red-300 px-5 py-3 transition-colors disabled:opacity-50"
          >
            {loading === "delete" ? "Deleting..." : "Delete"}
          </button>
        )}
      </div>
      <ConfirmModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={executeDelete}
        variant="simple"
        title="Delete this invoice"
        description="This will be permanently removed. This cannot be undone."
        confirmText="Delete"
        loading={loading === "delete"}
      />
    </div>
  );
}
