import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import MarkReadButton from "./MarkReadButton";
import BulkReadButton from "./BulkReadButton";
import DeleteButton from "./DeleteButton";

export const dynamic = "force-dynamic";

export default async function SubmissionsPage() {
  const ownerId = await requireAdminOwnerId();
  const adminSupabase = createAdminClient();

  const { data: submissions } = await adminSupabase
    .from("contact_submissions")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  const unreadCount = (submissions || []).filter((s) => !s.read).length;
  const unreadIds = (submissions || []).filter((s) => !s.read).map((s) => s.id);

  return (
    <>
      <PageHeading
        title="Submissions"
        subtitle={`${submissions?.length || 0} total${unreadCount > 0 ? ` · ${unreadCount} unread` : ""}`}
        actions={<BulkReadButton unreadIds={unreadIds} />}
      />

      {!submissions || submissions.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-4">◌</p>
          <p className="text-[var(--fg)] font-semibold mb-2">No submissions yet</p>
          <p className="text-[var(--muted)] text-sm">Contact form submissions will appear here.</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {submissions.map((sub) => (
            <div key={sub.id} className="py-6 border-t border-[var(--line)]">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold">{sub.name}</p>
                    {!sub.read && (
                      <span className="text-[9px] font-mono bg-[var(--accent)] text-white px-1.5 py-0.5 rounded-full">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="ui-label text-[var(--muted)] mt-1">{sub.email}</p>
                </div>
                <span className="ui-label text-[var(--muted)] shrink-0">
                  {new Date(sub.created_at).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
              <p className="text-[var(--muted)] text-sm leading-relaxed mb-4">{sub.message}</p>
              <div className="flex items-center gap-3">
                {!sub.read && <MarkReadButton id={sub.id} />}
                <Link
                  href={`/admin/clients/new?name=${encodeURIComponent(sub.name || "")}&email=${encodeURIComponent(sub.email || "")}`}
                  className="ui-label text-[var(--accent)] hover:text-[var(--fg)] transition-colors"
                >
                  Convert to Client →
                </Link>
                <DeleteButton id={sub.id} />
              </div>
            </div>
          ))}
          <div className="border-t border-[var(--line)]" />
        </div>
      )}
    </>
  );
}
