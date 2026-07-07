interface Tab {
  key: string;
  label: string;
  count?: number;
}

interface PillTabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (key: string) => void;
}

export default function PillTabs({ tabs, activeTab, onChange }: PillTabsProps) {
  return (
    <div className="relative flex gap-1 p-1 rounded-xl bg-[var(--bg-alt)] w-fit mb-8">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`pill-tab ${activeTab === tab.key ? "pill-tab-active" : "pill-tab-inactive"}`}
        >
          {tab.label}
          {tab.count !== undefined && tab.count > 0 && (
            <span className="ml-1.5 text-[10px] font-mono opacity-60">{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
