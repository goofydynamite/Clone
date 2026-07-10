import { createAdminClient } from "@/lib/supabase/admin";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import EmailTabs from "./EmailTabs";

export const dynamic = "force-dynamic";

export default async function AdminEmailPage() {
  const admin = createAdminClient();

  const [clientsRes, automationsRes, templatesRes] = await Promise.all([
    admin.from("profiles").select("id, full_name").eq("role", "client").order("full_name"),
    admin.from("email_automations").select("*").order("id"),
    admin.from("email_templates").select("id, slug, name, subject, body_html, variables").eq("is_active", true).order("name"),
  ]);

  // Get client emails via auth admin
  const clients = [];
  for (const c of clientsRes.data || []) {
    const {
      data: { user: authUser },
    } = await admin.auth.admin.getUserById(c.id);
    if (authUser?.email) {
      clients.push({ id: c.id, full_name: c.full_name, email: authUser.email });
    }
  }

  return (
    <>
      <PageHeading title="Email" subtitle="Compose, templates, history & automations" />
      <EmailTabs clients={clients} automations={automationsRes.data || []} templates={templatesRes.data || []} />
    </>
  );
}
