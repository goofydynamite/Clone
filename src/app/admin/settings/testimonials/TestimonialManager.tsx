"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Testimonial = {
  id: string;
  client_name: string | null;
  client_company: string | null;
  quote: string;
  rating: number | null;
  approved: boolean;
  featured: boolean;
  created_at: string;
};

export default function TestimonialManager({ testimonials }: { testimonials: Testimonial[] }) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const router = useRouter();

  const handleToggle = async (id: string, field: "approved" | "featured", current: boolean) => {
    setUpdatingId(id);
    await fetch("/api/testimonials", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: !current }),
    });
    setUpdatingId(null);
    router.refresh();
  };

  if (testimonials.length === 0) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-4xl mb-4">💬</p>
        <p className="text-[var(--fg)] font-semibold mb-2">No testimonials yet</p>
        <p className="text-[var(--muted)] text-sm">Testimonials will appear here when clients share them after giving positive feedback.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-w-3xl">
      {testimonials.map((t) => (
        <div key={t.id} className="py-6 border-t border-[var(--line)]">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <p className="font-semibold">{t.client_name || "Anonymous"}</p>
                {t.client_company && <span className="ui-label text-[var(--muted)]">{t.client_company}</span>}
                {t.rating && (
                  <span className="text-xs text-amber-400">{"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}</span>
                )}
              </div>
              <p className="ui-label text-[var(--muted)]">
                {new Date(t.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono text-[var(--muted)]">Approved</span>
                <button
                  onClick={() => handleToggle(t.id, "approved", t.approved)}
                  disabled={updatingId === t.id}
                  className="relative flex-shrink-0 disabled:opacity-50"
                  style={{ width: 36, height: 20 }}
                >
                  <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ background: t.approved ? "#22c55e" : "var(--line)" }} />
                  <span className="absolute top-[2px] w-4 h-4 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200" style={{ left: t.approved ? 18 : 2 }} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono text-[var(--muted)]">Featured</span>
                <button
                  onClick={() => handleToggle(t.id, "featured", t.featured)}
                  disabled={updatingId === t.id}
                  className="relative flex-shrink-0 disabled:opacity-50"
                  style={{ width: 36, height: 20 }}
                >
                  <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ background: t.featured ? "#7c3aed" : "var(--line)" }} />
                  <span className="absolute top-[2px] w-4 h-4 rounded-full bg-[var(--bg)] shadow-md border border-[var(--line)] transition-all duration-200" style={{ left: t.featured ? 18 : 2 }} />
                </button>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[var(--bg-alt)]/30 border border-[var(--line)]">
            <p className="text-sm text-[var(--muted)] leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
          </div>
        </div>
      ))}
      <div className="border-t border-[var(--line)]" />
    </div>
  );
}
