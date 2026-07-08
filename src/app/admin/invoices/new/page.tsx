import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import InvoiceForm from "../InvoiceForm";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const [clientsRes, projectsRes] = await Promise.all([
    adminSupabase
      .from("profiles")
      .select("id, full_name, company")
      .eq("role", "client")
      .eq("owner_id", ownerId)
      .order("full_name"),
    adminSupabase.from("projects").select("id, title, client_id").eq("owner_id", ownerId).order("title"),
  ]);

  return (
    <InvoiceForm
      clients={clientsRes.data || []}
      projects={projectsRes.data || []}
    />
  );
}
