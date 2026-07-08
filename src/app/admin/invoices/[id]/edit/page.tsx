import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import { notFound } from "next/navigation";
import InvoiceForm from "../../InvoiceForm";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export default async function EditInvoicePage({ params }: Props) {
  const ownerId = await requireAdminOwnerId();
  const { id } = await params;
  const adminSupabase = createAdminClient();

  const [invoiceRes, clientsRes, projectsRes] = await Promise.all([
    adminSupabase.from("invoices").select("*").eq("id", id).single(),
    adminSupabase
      .from("profiles")
      .select("id, full_name, company")
      .eq("role", "client")
      .eq("owner_id", ownerId)
      .order("full_name"),
    adminSupabase.from("projects").select("id, title, client_id").eq("owner_id", ownerId).order("title"),
  ]);

  if (!invoiceRes.data) notFound();

  const invoice = invoiceRes.data;

  return (
    <InvoiceForm
      clients={clientsRes.data || []}
      projects={projectsRes.data || []}
      invoice={{
        id: invoice.id,
        client_id: invoice.client_id,
        project_id: invoice.project_id,
        line_items: invoice.line_items || [],
        tax_percent: invoice.tax_percent,
        discount: Number(invoice.discount),
        due_date: invoice.due_date || "",
        notes: invoice.notes || "",
        status: invoice.status,
        invoice_number: invoice.invoice_number,
      }}
    />
  );
}
