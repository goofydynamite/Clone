import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOwnerId } from "@/lib/owner";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import DataTable from "@/components/admin-dashboard/DataTable";

export const dynamic = "force-dynamic";

const columns = [
  { key: "title", label: "Title", width: "2fr" },
  { key: "slug", label: "Slug", width: "1.5fr" },
  { key: "status", label: "Status", width: "1fr" },
  { key: "created", label: "Created", width: "1fr" },
];

export default async function AdminPostsPage() {
  await requireAdminOwnerId();
  const supabase = createAdminClient();

  const { data: posts } = await supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHeading
        title="Blog"
        subtitle={`${posts?.length || 0} total`}
        actions={
          <Link href="/admin/posts/new" className="btn-accent">+ New Post</Link>
        }
      />

      <DataTable
        columns={columns}
        isEmpty={!posts || posts.length === 0}
        emptyMessage="No posts yet. Create your first one."
      >
        {(posts || []).map((post) => (
          <Link
            key={post.id}
            href={`/admin/posts/${post.id}`}
            className="grid grid-cols-1 md:grid-cols-[2fr_1.5fr_1fr_1fr] gap-2 px-6 py-4 border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--bg-alt)] transition-colors items-center"
          >
            <span className="text-[14px] font-semibold text-[var(--fg)]">{post.title}</span>
            <span className="text-[13px] text-[var(--muted)] font-mono">/{post.slug}</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider w-fit ${
                post.published
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-zinc-500/10 text-zinc-400"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${post.published ? "bg-emerald-400" : "bg-zinc-400"}`} />
              {post.published ? "Published" : "Draft"}
            </span>
            <span className="text-[13px] text-[var(--muted)]">
              {new Date(post.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </Link>
        ))}
      </DataTable>
    </>
  );
}
