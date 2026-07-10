"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ComposeTab from "./ComposeTab";
import TemplatesTab from "./TemplatesTab";
import HistoryTab from "./HistoryTab";
import AutomationsTab from "./AutomationsTab";

type Client = { id: string; full_name: string | null; email: string };
type Automation = {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_detail: string | null;
  enabled: boolean;
  last_run_at: string | null;
};
type Template = {
  id: string;
  slug: string;
  name: string;
  subject: string;
  body_html: string;
  variables: string[];
};

const tabs = [
  { key: "compose", label: "Compose" },
  { key: "templates", label: "Templates" },
  { key: "history", label: "History" },
  { key: "automations", label: "Automations" },
];

export default function EmailTabs({
  clients,
  automations,
  templates,
}: {
  clients: Client[];
  automations: Automation[];
  templates: Template[];
}) {
  const [activeTab, setActiveTab] = useState("compose");

  return (
    <>
      <div className="flex gap-1 border-b border-[var(--line)] mb-8">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-3 text-sm transition-colors relative ${
              activeTab === tab.key ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {tab.label}
            {activeTab === tab.key && <span className="absolute bottom-0 left-0 right-0 h-px bg-[var(--accent)]" />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {activeTab === "compose" && <ComposeTab clients={clients} templates={templates} />}
          {activeTab === "templates" && <TemplatesTab />}
          {activeTab === "history" && <HistoryTab />}
          {activeTab === "automations" && <AutomationsTab automations={automations} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
