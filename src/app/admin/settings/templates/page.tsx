import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import TemplateEditor from "./TemplateEditor";

export const dynamic = "force-dynamic";

export default async function EmailTemplatesPage() {
  const supabase = await createClient();

  const { data: templates } = await supabase
    .from("email_templates")
    .select("*")
    .order("name");

  return (
    <>
      <PageHeading
        title="Email Templates"
        subtitle="Customize the emails sent to clients"
        actions={
          <Link href="/admin/settings" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            ← Settings
          </Link>
        }
      />
      <TemplateEditor templates={templates || []} />
    </>
  );
}
