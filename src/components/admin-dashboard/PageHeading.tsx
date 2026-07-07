interface PageHeadingProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function PageHeading({ title, subtitle, actions }: PageHeadingProps) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between mb-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-[var(--fg)] tracking-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-[var(--muted)] mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3 mt-4 md:mt-0">{actions}</div>}
    </div>
  );
}
