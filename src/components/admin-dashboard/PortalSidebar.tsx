"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FolderKanban, Receipt, FileSignature,
  TrendingUp, FileText, KeyRound, PenSquare, Inbox, Settings, Shield,
  HelpCircle, Newspaper, MessageSquare,
} from "lucide-react";

type NavItem = { label: string; href: string; icon: string; badge?: number };

const ICON_MAP: Record<string, React.ElementType> = {
  "◆": LayoutDashboard,
  "◉": Users,
  "▣": FolderKanban,
  "◈": Receipt,
  "✎": FileSignature,
  "◇": TrendingUp,
  "▤": FileText,
  "◎": KeyRound,
  "▥": PenSquare,
  "◌": Inbox,
  "❖": Newspaper,
  "✦": MessageSquare,
  "⚙": Settings,
};

function getIcon(item: NavItem): React.ElementType {
  return ICON_MAP[item.icon] || Shield;
}

export default function PortalSidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const mainItems = items.slice(0, 6);
  const secondaryItems = items.slice(6);

  return (
    <aside className="hidden lg:flex lg:w-[280px] lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:border-r lg:border-[var(--line)] lg:bg-[var(--bg)]/70 lg:backdrop-blur-2xl">
      <div className="px-6 pt-6 pb-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--accent)]/25 to-[var(--accent-2)]/15 text-[var(--accent)] font-serif italic text-lg">
            E
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--fg)] tracking-tight">Elif Studio</p>
            <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-[var(--muted)]">Admin</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 overflow-y-auto portal-scroll">
        <p className="section-label mb-2">Main</p>
        <ul className="flex flex-col gap-0.5 mb-6">
          {mainItems.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} Icon={getIcon(item)} />
          ))}
        </ul>

        {secondaryItems.length > 0 && (
          <>
            <p className="section-label mb-2">Content</p>
            <ul className="flex flex-col gap-0.5">
              {secondaryItems.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} Icon={getIcon(item)} />
              ))}
            </ul>
          </>
        )}
      </nav>

      <div className="px-3 pb-4 pt-3 border-t border-[var(--line)] flex flex-col gap-3">
        <a
          href="mailto:elifstudioindia@gmail.com"
          className="rounded-2xl p-4 bg-gradient-to-br from-[var(--accent)]/25 to-[var(--accent-2)]/10 border border-[var(--accent)]/20 flex flex-col gap-2"
        >
          <HelpCircle size={18} className="text-[var(--accent)]" />
          <p className="text-[12px] font-semibold text-[var(--fg)]">Need help?</p>
          <p className="text-[10px] text-[var(--muted)] leading-relaxed">Reach out to the team anytime.</p>
        </a>

        <Link
          href="/admin/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-alt)] transition-all duration-200"
        >
          <Settings size={18} className="text-[var(--muted)]" />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}

function NavLink({ item, pathname, Icon }: { item: NavItem; pathname: string; Icon: React.ElementType }) {
  const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href + "/"));

  return (
    <li>
      <Link
        href={item.href}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all duration-200 group ${
          active
            ? "bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] text-white shadow-[0_4px_18px_rgba(0,117,255,0.35)] border border-transparent"
            : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-alt)] border border-transparent"
        }`}
      >
        <Icon size={18} className={active ? "text-white" : "text-[var(--muted)]"} />
        <span className="flex-1">{item.label}</span>
        {item.badge !== undefined && item.badge > 0 && (
          <span className="text-[9px] font-mono bg-[var(--accent)] text-white px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
            {item.badge}
          </span>
        )}
      </Link>
    </li>
  );
}
