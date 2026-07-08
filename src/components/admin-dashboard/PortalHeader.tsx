"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings, Menu, X } from "lucide-react";

import Breadcrumb from "./Breadcrumb";
import AvatarCircle from "./AvatarCircle";
import LogoutButton from "./LogoutButton";

type NavItem = { label: string; href: string; icon: string };

interface PortalHeaderProps {
  userName?: string;
  navItems: NavItem[];
}

export default function PortalHeader({ userName, navItems }: PortalHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 h-16 border-b border-[var(--line)] bg-[var(--bg)]/70 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMenuOpen(true)}
            className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-alt)] transition-all"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="lg:hidden">
            <span className="text-[12px] font-semibold text-[var(--fg)]">Admin</span>
          </div>
          <div className="hidden lg:block">
            <Breadcrumb />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href="/admin/settings"
            className="w-9 h-9 rounded-xl items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-alt)] transition-all hidden sm:flex"
          >
            <Settings size={18} />
          </Link>

          <div className="flex items-center gap-3 ml-1 pl-3 border-l border-[var(--line)]">
            {userName && <span className="text-[12px] text-[var(--muted)] hidden sm:inline">{userName}</span>}
            <AvatarCircle name={userName || "U"} size="sm" />
          </div>

          <LogoutButton />
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="absolute top-0 left-0 bottom-0 w-[280px] bg-[var(--bg)] border-r border-[var(--line)] flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--line)]">
              <span className="text-[13px] font-semibold text-[var(--fg)]">Elif Studio Admin</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 px-3">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-0.5 transition-colors ${
                      active ? "bg-[var(--accent)]/10 text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg-alt)]"
                    }`}
                  >
                    <span className="text-[13px] font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
