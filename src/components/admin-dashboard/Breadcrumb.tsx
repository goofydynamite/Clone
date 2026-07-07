"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ROUTE_LABELS: Record<string, string> = {
  admin: "Admin",
  clients: "Clients",
  projects: "Projects",
  invoices: "Invoices",
  contracts: "Contracts",
  finance: "Finance",
  tickets: "Tickets",
  email: "Email",
  documents: "Documents",
  credentials: "Credentials",
  posts: "Blog",
  submissions: "Submissions",
  settings: "Settings",
  new: "New",
  edit: "Edit",
  recurring: "Recurring",
};

export default function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length <= 1) return null;

  const crumbs = segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const isLast = i === segments.length - 1;
    const isUuid = /^[0-9a-f]{8}-/.test(seg);
    const label = isUuid ? "Detail" : ROUTE_LABELS[seg] || seg;
    return { href, label, isLast };
  });

  return (
    <nav className="flex items-center gap-1.5 text-[12px]">
      {crumbs.map((crumb, i) => (
        <span key={crumb.href} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-[var(--muted)]">/</span>}
          {crumb.isLast ? (
            <span className="text-[var(--fg)] font-medium">{crumb.label}</span>
          ) : (
            <Link href={crumb.href} className="text-[var(--muted)] hover:text-[var(--fg)] transition-colors">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
