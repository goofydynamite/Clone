"use client";

interface Point {
  label: string;
  value: number;
}

interface RevenueAreaChartProps {
  data: Point[];
  height?: number;
}

// Catmull-Rom -> cubic bezier smoothing, matching the smooth-curve look of
// Vision UI's ApexCharts area series without pulling in a charting library.
function smoothPath(points: [number, number][]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export default function RevenueAreaChart({ data, height = 220 }: RevenueAreaChartProps) {
  const W = 760;
  const H = height;
  const padTop = 16;
  const padBottom = 28;
  const padX = 8;
  const max = Math.max(...data.map((d) => d.value), 1);
  const gridLines = 4;

  const points: [number, number][] = data.map((d, i) => {
    const x = padX + (i / (data.length - 1)) * (W - padX * 2);
    const y = padTop + (1 - d.value / max) * (H - padTop - padBottom);
    return [x, y];
  });

  const linePath = smoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1][0]},${H - padBottom} L ${points[0][0]},${H - padBottom} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="revenue-area-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0075FF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0075FF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="revenue-line-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0075FF" />
          <stop offset="100%" stopColor="#2CD9FF" />
        </linearGradient>
      </defs>

      {Array.from({ length: gridLines }).map((_, i) => {
        const y = padTop + (i / (gridLines - 1)) * (H - padTop - padBottom);
        return (
          <line
            key={i}
            x1={padX}
            y1={y}
            x2={W - padX}
            y2={y}
            stroke="#56577A"
            strokeOpacity="0.3"
            strokeDasharray="4 4"
          />
        );
      })}

      <path d={areaPath} fill="url(#revenue-area-fill)" />
      <path d={linePath} fill="none" stroke="url(#revenue-line-stroke)" strokeWidth="2.5" strokeLinecap="round" />

      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#0075FF" className="opacity-0 hover:opacity-100 transition-opacity" />
      ))}

      {data.map((d, i) => (
        <text
          key={d.label}
          x={padX + (i / (data.length - 1)) * (W - padX * 2)}
          y={H - 8}
          fontSize="10"
          fill="#a0aec0"
          textAnchor="middle"
        >
          {d.label}
        </text>
      ))}
    </svg>
  );
}
