"use client";

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";

type Client = {
  id: string;
  full_name: string | null;
  company: string | null;
};

type Project = {
  id: string;
  title: string;
  client_id: string | null;
};

type LineItem = {
  description: string;
  quantity: number;
  rate: number;
};

type InvoiceData = {
  id?: string;
  client_id: string;
  project_id: string | null;
  line_items: (LineItem & { amount: number })[];
  tax_percent: number;
  discount: number;
  due_date: string;
  notes: string;
  status: string;
  invoice_number?: string;
};

type Props = {
  clients: Client[];
  projects: Project[];
  invoice?: InvoiceData;
};

const emptyItem: LineItem = { description: "", quantity: 1, rate: 0 };

export default function InvoiceForm({ clients, projects, invoice }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedClient = searchParams.get("client") || "";

  const [clientId, setClientId] = useState(invoice?.client_id || preselectedClient);
  const [projectId, setProjectId] = useState(invoice?.project_id || "");
  const [lineItems, setLineItems] = useState<LineItem[]>(
    invoice?.line_items?.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      rate: i.rate,
    })) || [{ ...emptyItem }]
  );
  const [taxPercent, setTaxPercent] = useState(invoice?.tax_percent ?? 18);
  const [discount, setDiscount] = useState(invoice?.discount ?? 0);
  const [dueDate, setDueDate] = useState(invoice?.due_date || "");
  const [notes, setNotes] = useState(invoice?.notes || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!invoice?.id;

  // Filter projects by selected client
  const filteredProjects = useMemo(
    () => (clientId ? projects.filter((p) => p.client_id === clientId) : projects),
    [clientId, projects]
  );

  // Calculate totals
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const taxAmount = Math.round(subtotal * (taxPercent / 100) * 100) / 100;
  const total = subtotal + taxAmount - discount;

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const addLineItem = () => {
    setLineItems((prev) => [...prev, { ...emptyItem }]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (action: "draft" | "send" | "paid") => {
    setLoading(true);
    setError("");

    // Validate
    const validItems = lineItems.filter((i) => i.description.trim() && i.rate > 0);
    if (!clientId) {
      setError("Please select a client");
      setLoading(false);
      return;
    }
    if (validItems.length === 0) {
      setError("Add at least one line item with a description and rate");
      setLoading(false);
      return;
    }

    const status = action === "paid" ? "paid" : action === "send" ? "sent" : "draft";

    const payload = {
      client_id: clientId,
      project_id: projectId || null,
      line_items: validItems,
      tax_percent: taxPercent,
      discount,
      due_date: dueDate || null,
      notes,
      status,
    };

    try {
      const url = isEdit ? `/api/invoices/${invoice.id}` : "/api/invoices";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save invoice");
        setLoading(false);
        return;
      }

      // If editing and sending now, also hit the send endpoint
      if (isEdit && action === "send" && invoice.status === "draft") {
        await fetch(`/api/invoices/${invoice.id}/send`, { method: "POST" });
      }

      router.push("/admin/invoices");
      router.refresh();
    } catch {
      setError("Something went wrong");
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeading
        title={isEdit ? `Edit ${invoice.invoice_number}` : "New Invoice"}
        actions={
          <Link
            href="/admin/invoices"
            className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
          >
            Cancel
          </Link>
        }
      />

      <div className="max-w-3xl">
        {/* Client + Project */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div>
            <label htmlFor="client" className="eyebrow block mb-2">
              Client
            </label>
            <select
              id="client"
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
                  {c.company ? ` (${c.company})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project" className="eyebrow block mb-2">
              Project (optional)
            </label>
            <select
              id="project"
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
        </div>

        {/* Due date */}
        <div className="mb-8">
          <label htmlFor="due" className="eyebrow block mb-2">
            Due Date
          </label>
          <input
            id="due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="glass-select w-full md:w-64"
          />
        </div>

        {/* Line items */}
        <div className="mb-8">
          <p className="eyebrow mb-4">Line Items</p>

          <div className="glass-card overflow-hidden">
            {/* Header */}
            <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-3 text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] border-b border-[var(--line)]">
              <div className="col-span-5">Description</div>
              <div className="col-span-2">Qty</div>
              <div className="col-span-2">Rate (₹)</div>
              <div className="col-span-2 text-right">Amount</div>
              <div className="col-span-1" />
            </div>

            {/* Rows */}
            {lineItems.map((item, i) => (
              <div
                key={i}
                className="grid grid-cols-12 gap-3 px-4 py-3 border-b border-[var(--line)] items-center"
              >
                <div className="col-span-12 md:col-span-5">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateLineItem(i, "description", e.target.value)}
                    placeholder="Description"
                    className="w-full bg-transparent border border-[var(--line)] px-3 py-2 rounded text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      updateLineItem(i, "quantity", Math.max(1, parseInt(e.target.value) || 1))
                    }
                    min={1}
                    className="w-full bg-transparent border border-[var(--line)] px-3 py-2 rounded text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>
                <div className="col-span-4 md:col-span-2">
                  <input
                    type="number"
                    value={item.rate || ""}
                    onChange={(e) =>
                      updateLineItem(i, "rate", Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    min={0}
                    placeholder="0"
                    className="w-full bg-transparent border border-[var(--line)] px-3 py-2 rounded text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>
                <div className="col-span-3 md:col-span-2 text-right">
                  <span className="text-sm font-mono">
                    ₹{(item.quantity * item.rate).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="col-span-1 text-right">
                  <button
                    onClick={() => removeLineItem(i)}
                    disabled={lineItems.length <= 1}
                    className="text-[var(--muted)] hover:text-red-400 transition-colors disabled:opacity-30 text-sm"
                    aria-label="Remove line item"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}

            {/* Add row */}
            <div className="px-4 py-3">
              <button
                onClick={addLineItem}
                className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
              >
                + Add Line Item
              </button>
            </div>
          </div>
        </div>

        {/* Tax, discount, totals */}
        <div className="glass-card p-5 mb-8">
          <div className="flex flex-col gap-4 max-w-sm ml-auto">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--muted)]">Subtotal</span>
              <span className="text-sm font-mono">
                ₹{subtotal.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--muted)]">Tax</span>
                <input
                  type="number"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(Math.max(0, parseFloat(e.target.value) || 0))}
                  min={0}
                  max={100}
                  className="w-16 bg-transparent border border-[var(--line)] px-2 py-1 rounded text-sm text-[var(--fg)] text-center focus:outline-none focus:border-[var(--accent)] transition-colors"
                />
                <span className="text-sm text-[var(--muted)]">%</span>
              </div>
              <span className="text-sm font-mono">
                ₹{taxAmount.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--muted)]">Discount</span>
                <span className="text-sm text-[var(--muted)]">₹</span>
                <input
                  type="number"
                  value={discount || ""}
                  onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                  min={0}
                  placeholder="0"
                  className="w-24 bg-transparent border border-[var(--line)] px-2 py-1 rounded text-sm text-[var(--fg)] focus:outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
              {discount > 0 && (
                <span className="text-sm font-mono text-green-400">
                  -₹{discount.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[var(--line)]">
              <span className="font-semibold">Total</span>
              <span className="font-display text-2xl">
                ₹{Math.max(0, total).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="mb-8">
          <label htmlFor="notes" className="eyebrow block mb-2">
            Notes to Client (optional)
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Payment terms, bank details, or any additional notes..."
            className="glass-input w-full resize-none"
          />
        </div>

        {/* Error */}
        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleSubmit("draft")}
            disabled={loading}
            className="btn-glass disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save as Draft"}
          </button>
          <button
            onClick={() => handleSubmit("send")}
            disabled={loading}
            className="btn-accent disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send to Client →"}
          </button>
          {!isEdit && (
            <button
              onClick={() => handleSubmit("paid")}
              disabled={loading}
              className="ui-label border border-green-500/30 text-green-400 px-5 py-3 rounded-lg hover:bg-green-500/10 transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : "Create as Paid ✓"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
