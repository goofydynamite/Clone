"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function MarkReadButton({ id }: { id: string }) {
  const router = useRouter();

  const handleClick = async () => {
    const supabase = createClient();
    await supabase
      .from("contact_submissions")
      .update({ read: true })
      .eq("id", id);
    router.refresh();
  };

  return (
    <button
      onClick={handleClick}
      className="ui-label hover:text-[var(--accent)] transition-colors"
    >
      Mark as read
    </button>
  );
}
