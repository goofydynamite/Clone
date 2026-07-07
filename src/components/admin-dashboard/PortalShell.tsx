"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

import PortalSidebar from "./PortalSidebar";
import PortalHeader from "./PortalHeader";
import "@/app/admin/admin.css";

type NavItem = { label: string; href: string; icon: string; badge?: number };

interface PortalShellProps {
  children: React.ReactNode;
  userName?: string;
  navItems: NavItem[];
}

export default function PortalShell({ children, userName, navItems }: PortalShellProps) {
  const pathname = usePathname();

  return (
    <div className="admin-shell">
      <PortalSidebar items={navItems} />

      <div className="lg:pl-[280px]">
        <PortalHeader userName={userName} navItems={navItems} />

        <main className="px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-8 max-w-[1200px] mx-auto pb-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
