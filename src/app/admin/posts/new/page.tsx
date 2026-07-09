"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PageHeading from "@/components/admin-dashboard/PageHeading";

export default function NewPostPage() {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const generateSlug = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from("posts").insert({
      title,
      slug: slug || generateSlug(title),
      excerpt,
      content,
      published,
      author_id: user?.id,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/admin/posts");
  };

  return (
    <>
      <PageHeading
        title="New Post"
        actions={
          <Link href="/admin/posts" className="ui-label text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
            Cancel
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="max-w-2xl flex flex-col gap-6">
        <div>
          <label htmlFor="title" className="eyebrow block mb-2">Title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slug) setSlug(generateSlug(e.target.value));
            }}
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
          <span className="ui-label">Publish immediately</span>
        </label>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="btn-accent w-fit disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create post →"}
        </button>
      </form>
    </>
  );
}
