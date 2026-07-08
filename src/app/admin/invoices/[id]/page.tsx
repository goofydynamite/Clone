import { createAdminClient } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import StatusBadge from "@/components/admin-dashboard/StatusBadge";
import InvoiceActions from "./InvoiceActions";
import InstallmentPlan from "@/components/admin-dashboard/InstallmentPlan";
import { InstallmentPlanAdmin } from "./InstallmentPlanAdmin";

type LineItem = {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
};

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export default async function AdminInvoiceDetailPage({ params }: Props) {
  const { id } = await params;
  const adminSupabase = createAdminClient();

  const [invoiceRes, paymentsRes] = await Promise.all([
    adminSupabase
      .from("invoices")
      .select("*, profiles:client_id(full_name, company)")
      .eq("id", id)
      .single(),
    adminSupabase
      .from("payments")
      .select("*")
      .eq("invoice_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!invoiceRes.data) notFound();

  const invoice = invoiceRes.data;
  const payments = paymentsRes.data || [];
  const lineItems: LineItem[] = Array.isArray(invoice.line_items)
    ? invoice.line_items
    : [];

  return (
    <>
      <PageHeading
        title={invoice.invoice_number}
        actions={
          <div className="flex items-center gap-3">
            <Link
              href="/admin/invoices"
              className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              ← Invoices
            </Link>
          </div>
        }
      />

      {/* Status + dates */}
      <div className="flex flex-wrap items-center gap-4 mb-8">
        <StatusBadge status={invoice.status} />
        <span className="ui-label text-[var(--muted)]">
          Created{" "}
          {new Date(invoice.created_at).toLocaleDateString("en-IN", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        {invoice.due_date && (
          <span className="ui-label text-[var(--muted)]">
            Due{" "}
            {new Date(invoice.due_date).toLocaleDateString("en-IN", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        )}
        {invoice.paid_at && (
          <span className="ui-label text-green-400">
            Paid{" "}
            {new Date(invoice.paid_at).toLocaleDateString("en-IN", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        )}
      </div>

      {/* Client info */}
      <div className="glass-card p-5 mb-8">
        <p className="eyebrow mb-3">Client</p>
        <p className="font-semibold">
          {invoice.profiles?.full_name || "Unknown"}
        </p>
        {invoice.profiles?.company && (
          <p className="text-[var(--muted)] text-sm">
            {invoice.profiles.company}
          </p>
        )}
        <Link
          href={`/admin/clients/${invoice.client_id}`}
          className="ui-label text-[var(--accent)] mt-2 inline-block"
        >
          View Client →
        </Link>
      </div>

      {/* Line items */}
      <div className="glass-card overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-[var(--line)]">
          <p className="eyebrow">Line Items</p>
        </div>

        <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] border-b border-[var(--line)]">
          <div className="col-span-6">Description</div>
          <div className="col-span-2 text-right">Qty</div>
          <div className="col-span-2 text-right">Rate</div>
          <div className="col-span-2 text-right">Amount</div>
        </div>

        {lineItems.map((item, i) => (
          <div
            key={i}
            className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[var(--line)] last:border-b-0"
          >
            <div className="col-span-12 md:col-span-6 text-sm">
              {item.description}
            </div>
            <div className="col-span-4 md:col-span-2 text-right text-sm">
              {item.quantity}
            </div>
            <div className="col-span-4 md:col-span-2 text-right text-sm font-mono">
              ₹{Number(item.rate).toLocaleString("en-IN")}
            </div>
            <div className="col-span-4 md:col-span-2 text-right text-sm font-mono">
              ₹{Number(item.amount).toLocaleString("en-IN")}
            </div>
          </div>
        ))}

        {/* Totals */}
        <div className="border-t border-[var(--line)] px-6 py-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--muted)]">Subtotal</span>
            <span className="font-mono">
              ₹{Number(invoice.subtotal).toLocaleString("en-IN")}
            </span>
          </div>
          {Number(invoice.tax_amount) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">
                Tax ({invoice.tax_percent}% GST)
              </span>
              <span className="font-mono">
                ₹{Number(invoice.tax_amount).toLocaleString("en-IN")}
              </span>
            </div>
          )}
          {Number(invoice.discount) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Discount</span>
              <span className="font-mono text-green-400">
                -₹{Number(invoice.discount).toLocaleString("en-IN")}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-[var(--line)]">
            <span className="font-semibold">Total</span>
            <span className="font-display text-2xl">
              {invoice.currency || "INR"}{" "}
              {Number(invoice.total).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="glass-card p-5 mb-8">
          <p className="eyebrow mb-2">Notes</p>
          <p className="text-[var(--muted)] text-sm leading-relaxed">
            {invoice.notes}
          </p>
        </div>
      )}

      {/* Installment Plan */}
      {invoice.has_installments ? (
        <InstallmentPlan invoiceId={invoice.id} total={Number(invoice.total)} role="admin" />
      ) : (invoice.status === "sent" || invoice.status === "overdue") ? (
        <InstallmentPlanAdmin invoiceId={invoice.id} total={Number(invoice.total)} />
      ) : null}

      {/* Payments */}
      {payments.length > 0 && (
        <div className="glass-card overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-[var(--line)]">
            <p className="eyebrow">Payment History</p>
          </div>
          {payments.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)] last:border-b-0"
            >
              <div>
                <p className="text-sm">
                  ₹{Number(p.amount).toLocaleString("en-IN")} via{" "}
                  {p.method}
                </p>
                <p className="ui-label text-[var(--muted)] mt-0.5">
                  {p.razorpay_payment_id || p.transaction_id || "—"}
                </p>
              </div>
              <div className="text-right">
                <StatusBadge status={p.status} />
                <p className="ui-label text-[var(--muted)] mt-1">
                  {new Date(p.created_at).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Download PDF */}
      <div className="mb-8">
        <a
          href={`/api/invoices/${invoice.id}/pdf`}
          target="_blank"
          rel="noreferrer"
          className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
        >
          Download PDF ↓
        </a>
      </div>

      {/* Actions */}
      <InvoiceActions
        invoiceId={invoice.id}
        status={invoice.status}
        invoiceData={{
          client_id: invoice.client_id,
          project_id: invoice.project_id,
          line_items: lineItems,
          tax_percent: invoice.tax_percent,
          discount: Number(invoice.discount),
          due_date: invoice.due_date || "",
          notes: invoice.notes || "",
          status: invoice.status,
          invoice_number: invoice.invoice_number,
        }}
      />
    </>
  );
}
