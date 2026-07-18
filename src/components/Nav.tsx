import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";

import { MetaballText } from "@/components/MetaballText";

interface NavLink {
  label: string;
  href: string;
}

// All content lives as sections on this single page -- there are no
// separate /about, /projects, /contact routes, so each link points at its
// matching in-page section instead of a 404. "Blog" has no matching
// section anywhere on the page yet, so it's left pointing at its own route
// until a blog section/page exists.
const NAV_LINKS: NavLink[] = [
  { label: "Services", href: "#service" },
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Blog", href: "/blogs" },
  { label: "Contact", href: "#final-cta" },
];

const NAV_LINK_CLASSES =
  "text-sm font-normal text-white transition-colors duration-200 hover:text-brand";

export function Nav() {
  return (
    <header className="flex w-full items-center justify-between bg-transparent px-[72px] pt-10 pb-0">
      {/* TODO: swap for the real Elif Studio logomark once the asset file is provided */}
      <Link href="/" className="text-lg font-bold leading-none tracking-tight text-white">
        Elif Studio<span className="text-brand">.</span>
      </Link>

      <nav className="hidden h-[54px] items-center gap-14 rounded-full bg-transparent px-8 py-4 shadow-[inset_0.5px_0.5px_0px_rgba(134,134,134,0.5)] md:flex">
        {NAV_LINKS.map((link) =>
          link.href.startsWith("#") ? (
            <a key={link.label} href={link.href} className={NAV_LINK_CLASSES}>
              <MetaballText
                text={link.label}
                initialColor="var(--foreground)"
                hoverColor="var(--color-brand)"
              />
            </a>
          ) : (
            <Link key={link.label} href={link.href} className={NAV_LINK_CLASSES}>
              <MetaballText
                text={link.label}
                initialColor="var(--foreground)"
                hoverColor="var(--color-brand)"
              />
            </Link>
          )
        )}
      </nav>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full shadow-[inset_0.5px_0.5px_0px_rgba(134,134,134,0.5)] md:hidden"
        >
          <Menu className="h-5 w-5 text-muted-foreground" />
        </button>

        <button
          type="button"
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Let&apos;s Chat!
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
