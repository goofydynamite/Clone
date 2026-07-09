import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ActivityLog from "./ActivityLog";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const adminSupabase = createAdminClient();

  const { data: activity } = await adminSupabase
    .from("activity_log")
    .select("*, profiles:user_id(full_name, role)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <>
      <PageHeading title="Settings" subtitle="Activity log and team settings" />

      {/* Activity log */}
      <div className="mb-12">
        <p className="eyebrow mb-6">Activity Log</p>
        <ActivityLog entries={activity || []} />
      </div>

      <div className="glass-card p-8">
        <div className="flex flex-col gap-4">
          <Link href="/admin/settings/security" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Security</p>
              <p className="ui-label text-[var(--muted)] mt-1">Two-factor authentication & session management</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/announcements" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Announcements</p>
              <p className="ui-label text-[var(--muted)] mt-1">Manage portal banners shown to clients</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/testimonials" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Testimonials</p>
              <p className="ui-label text-[var(--muted)] mt-1">Approve and feature client testimonials</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/templates" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Email Templates</p>
              <p className="ui-label text-[var(--muted)] mt-1">Customize emails sent to clients</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/audit-log" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Audit Log</p>
              <p className="ui-label text-[var(--muted)] mt-1">Searchable, filterable log of all activity</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/knowledge-base" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Knowledge Base</p>
              <p className="ui-label text-[var(--muted)] mt-1">Help articles for clients</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/canned-responses" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Canned Responses</p>
              <p className="ui-label text-[var(--muted)] mt-1">Pre-written reply templates for support tickets</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <Link href="/admin/settings/webhooks" className="group flex items-center justify-between py-4 border-b border-[var(--line)]">
            <div>
              <p className="font-semibold group-hover:text-[var(--accent)] transition-colors">Telegram Alerts</p>
              <p className="ui-label text-[var(--muted)] mt-1">Real-time notifications on your phone</p>
            </div>
            <span className="ui-label text-[var(--muted)]">→</span>
          </Link>
          <div className="py-4">
            <p className="text-[var(--muted)] text-sm">
              Team management and role-based access coming soon.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
