"use client";

interface Point {
  label: string;
  value: number;
}

interface InvoiceBarChartProps {
  data: Point[];
  height?: number;
}

export default function InvoiceBarChart({ data, height = 220 }: InvoiceBarChartProps) {
  const W = 280;
  const H = height;
  const padTop = 16;
  const padBottom = 28;
  const padX = 12;
  const max = Math.max(...data.map((d) => d.value), 1);
  const gap = 8;
  const barW = (W - padX * 2 - gap * (data.length - 1)) / data.length;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="invoice-bar-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#a0aec0" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {data.map((d, i) => {
        const barH = Math.max(2, (d.value / max) * (H - padTop - padBottom));
        const x = padX + i * (barW + gap);
        const y = H - padBottom - barH;
        return (
          <rect key={d.label} x={x} y={y} width={barW} height={barH} rx={barW / 2} fill="url(#invoice-bar-fill)" />
        );
      })}

      {data.map((d, i) => {
        if (i % 2 !== 0 && data.length > 6) return null;
        const x = padX + i * (barW + gap) + barW / 2;
        return (
          <text key={d.label} x={x} y={H - 8} fontSize="9" fill="#a0aec0" textAnchor="middle">
            {d.label}
          </text>
        );
      })}
    </svg>
  );
}
