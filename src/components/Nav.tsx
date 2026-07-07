import Link from "next/link";
import { ArrowRight, Menu } from "lucide-react";

interface NavLink {
  label: string;
  href: string;
}

const NAV_LINKS: NavLink[] = [
  { label: "Services", href: "#service" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Blog", href: "/blogs" },
  { label: "Contact", href: "/contact" },
];

const NAV_LINK_CLASSES =
  "text-sm font-normal text-brand transition-colors duration-200 hover:text-foreground";

export function Nav() {
  return (
    <header className="flex w-full items-center justify-between bg-transparent px-[72px] pt-10 pb-0">
      {/* TODO: swap for the real Elif Studio logomark once the asset file is provided */}
      <Link href="/" className="text-lg font-bold leading-none tracking-tight text-brand">
        Elif Studio<span className="text-brand">.</span>
      </Link>

      <nav className="hidden h-[54px] items-center gap-14 rounded-full bg-transparent px-8 py-4 shadow-[inset_0.5px_0.5px_0px_rgba(134,134,134,0.5)] md:flex">
        {NAV_LINKS.map((link) =>
          link.href.startsWith("#") ? (
            <a key={link.label} href={link.href} className={NAV_LINK_CLASSES}>
              {link.label}
            </a>
          ) : (
            <Link key={link.label} href={link.href} className={NAV_LINK_CLASSES}>
              {link.label}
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
