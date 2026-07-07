interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "compact" | "default" | "spacious";
}

const PADDING_MAP = {
  none: "",
  compact: "p-4",
  default: "p-6",
  spacious: "p-8",
};

export default function GlassCard({ children, className = "", padding = "default" }: GlassCardProps) {
  return (
    <div className={`glass-card ${PADDING_MAP[padding]} ${className}`}>
      {children}
    </div>
  );
}
