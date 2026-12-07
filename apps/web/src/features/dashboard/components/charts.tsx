import type { ReactNode } from 'react';
import { formatNumber } from '@/shared/lib/format';

export interface BarSeries {
  name: string;
  /** A CSS colour variable, like var(--chart-sales). */
  color: string;
  values: number[];
}

/** 20000 -> "20.0K" */
export const short = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1_000_000) return `${sign}${(a / 1_000_000).toFixed(1)}M`;
  if (a >= 1000) return `${sign}${(a / 1000).toFixed(1)}K`;
  return `${sign}${a}`;
};

/** A rounded-up maximum so the ticks are tidy: 7513 -> 10000. */
export const niceMax = (v: number) => {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  const f = v / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
};

interface BarChartProps {
  labels: string[];
  series: BarSeries[];
  /** Show a label every n bars. */
  every?: number;
  height?: number;
  /** The second series hangs below the zero line (Sales Statistics). */
  diverging?: boolean;
  label: string;
}

/** Grouped bars drawn in SVG, with a grid and a y axis. The summary is in aria-label; every bar has its value as a title. */
export function BarChart({ labels, series, every = 1, height = 230, diverging, label }: BarChartProps) {
  const W = 640;
  const left = 46;
  const bottom = 26;
  const top = 10;
  const plotH = height - bottom - top;
  const up = Math.max(...series.filter((_, i) => !diverging || i === 0).flatMap((s) => s.values), 0);
  const down = diverging ? Math.max(...(series[1]?.values ?? [0]), 0) : 0;
  const maxUp = niceMax(up);
  const maxDown = diverging ? niceMax(down) : 0;
  const span = maxUp + maxDown;
  const y = (v: number) => top + ((maxUp - v) / span) * plotH;
  const n = labels.length;
  const slot = (W - left) / n;
  const group = Math.min(slot * 0.72, 40);
  const barW = diverging ? group * 0.6 : group / series.length;
  const ticks = diverging ? [maxUp, maxUp / 2, 0, -maxDown / 2, -maxDown] : [0, 1, 2, 3, 4].map((i) => (maxUp / 4) * i);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} preserveAspectRatio="none">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={left - 6} y={y(t) + 4} textAnchor="end" className="chart__tick">
            {short(t)}
          </text>
        </g>
      ))}
      {labels.map((l, i) => {
        const cx = left + slot * i + slot / 2;
        return (
          <g key={`${l}-${i}`}>
            {series.map((s, k) => {
              const v = s.values[i] ?? 0;
              if (v <= 0) return null;
              const x = diverging ? cx - barW / 2 : cx - group / 2 + k * barW;
              const top0 = diverging && k === 1 ? y(0) : y(v);
              const h = diverging && k === 1 ? y(-v) - y(0) : y(0) - y(v);
              return (
                <rect key={s.name} x={x} y={top0} width={Math.max(barW - 2, 2)} height={Math.max(h, 1)} rx={2} fill={s.color}>
                  <title>{`${s.name} ${l}: ${formatNumber(v)}`}</title>
                </rect>
              );
            })}
            {i % every === 0 && (
              <text x={cx} y={height - 8} textAnchor="middle" className="chart__tick">
                {l}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export interface Slice {
  name: string;
  value: number;
  color: string;
}

/** A ring. With nothing to show it is a quiet grey ring, as in the design. */
export function Donut({ slices, size = 170, label, children }: { slices: Slice[]; size?: number; label: string; children?: ReactNode }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const sum = slices.reduce((a, s) => a + s.value, 0);
  let offset = 0;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" role="img" aria-label={label}>
        <circle cx="50" cy="50" r={r} className="donut__track" />
        {sum > 0 &&
          slices.map((s) => {
            const len = (s.value / sum) * c;
            const el = (
              <circle key={s.name} cx="50" cy="50" r={r} fill="none" stroke={s.color} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)">
                <title>{`${s.name}: ${s.value}`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
      </svg>
      {children && <div className="donut__center">{children}</div>}
    </div>
  );
}
