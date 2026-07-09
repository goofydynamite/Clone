"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";
import ConfirmModal from "@/components/admin-dashboard/ConfirmModal";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const [fetching, setFetching] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase.from("posts").select("*").eq("id", id).single();
      if (data) {
        setTitle(data.title);
        setSlug(data.slug);
        setExcerpt(data.excerpt || "");
        setContent(data.content);
        setPublished(data.published);
      }
      setFetching(false);
    };
    load();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase
      .from("posts")
      .update({ title, slug, excerpt, content, published, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/admin/posts");
  };

  const handleDelete = async () => {
    setDeleting(true);

    const supabase = createClient();
    await supabase.from("posts").delete().eq("id", id);
    router.push("/admin/posts");
  };

  if (fetching) {
    return (
      <>
        <PageHeading title="Edit Post" />
        <p className="text-[var(--muted)]">Loading...</p>
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Edit Post"
        actions={
          <>
            <Link href="/admin/posts" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
              ← Posts
            </Link>
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={deleting}
              className="ui-label text-red-400 hover:text-red-300 transition-colors disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Delete post"}
            </button>
          </>
        }
      />

      <form onSubmit={handleSubmit} className="max-w-2xl flex flex-col gap-6">
        <div>
          <label htmlFor="title" className="eyebrow block mb-2">Title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="glass-input w-full"
          />
        </div>

        <div>
          <label htmlFor="slug" className="eyebrow block mb-2">Slug</label>
          <input
            id="slug"
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="glass-input w-full"
          />
        </div>

        <div>
          <label htmlFor="excerpt" className="eyebrow block mb-2">Excerpt</label>
          <input
            id="excerpt"
            type="text"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="glass-input w-full"
          />
        </div>

        <div>
          <label htmlFor="content" className="eyebrow block mb-2">Content</label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={12}
            className="glass-input w-full resize-none font-mono text-sm"
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="ui-label">Published</span>
        </label>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-accent w-fit disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save changes →"}
        </button>
      </form>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        variant="danger"
        title="Delete this post?"
        description="This action cannot be undone. The post will be permanently removed."
        confirmText="Delete post"
        loading={deleting}
      />
    </>
  );
}
