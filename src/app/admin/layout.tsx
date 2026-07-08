import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import PortalShell from "@/components/admin-dashboard/PortalShell";

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin", icon: "◆" },
  { label: "Clients", href: "/admin/clients", icon: "◉" },
  { label: "Projects", href: "/admin/projects", icon: "▣" },
  { label: "Invoices", href: "/admin/invoices", icon: "◈" },
  { label: "Contracts", href: "/admin/contracts", icon: "✎" },
  { label: "Finance", href: "/admin/finance", icon: "◇" },
  { label: "Tickets", href: "/admin/tickets", icon: "▤" },
  { label: "Email", href: "/admin/email", icon: "◎" },
  { label: "Documents", href: "/admin/documents", icon: "▥" },
  { label: "Credentials", href: "/admin/credentials", icon: "◌" },
  { label: "Blog", href: "/admin/posts", icon: "❖" },
  { label: "Submissions", href: "/admin/submissions", icon: "✦" },
  { label: "Settings", href: "/admin/settings", icon: "⚙" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/login");

  return (
    <PortalShell userName={profile?.full_name || user.email || "Admin"} navItems={ADMIN_NAV}>
      {children}
    </PortalShell>
  );
}
