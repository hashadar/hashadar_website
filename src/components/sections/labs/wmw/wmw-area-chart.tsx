'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { wmw } from '@/data';
import {
  WmwChartTable,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { labelStepFor } from '@/components/sections/labs/wmw/wmw-pair-charts';
import { coverTicks } from '@/lib/wmw/chart-scale';
import { formatCalendarMonth } from '@/lib/wmw/format';

const PAD = { left: 80, right: 16, top: 12, bottom: 28 };

export type WmwAreaLayer = {
  key: string;
  fill: string;
  fillOpacity?: number;
  /** Upper and lower edge of the band, one entry per month. */
  hi: number[];
  lo: number[];
};

export type WmwAreaLine = {
  key: string;
  stroke: string;
  values: number[];
  dash?: string;
  /** Hold each value until the next month, for balances. */
  step?: boolean;
  width?: number;
};

export type WmwAreaRow = {
  label: string;
  values: Array<number | null>;
  format: (v: number) => string;
};

/**
 * Time series on one shared axis: shaded bands and lines, a hover readout and
 * arrow-key stepping, with a table fallback. Rows drive the tooltip and table.
 */
export function WmwAreaChart({
  months,
  layers = [],
  lines = [],
  rows,
  formatTick,
  minValue,
  maxValue,
  height = 260,
  ariaLabel,
  markers = [],
}: {
  months: string[];
  layers?: WmwAreaLayer[];
  lines?: WmwAreaLine[];
  rows: WmwAreaRow[];
  formatTick: (v: number) => string;
  /** Force the axis to include these values. */
  minValue?: number;
  maxValue?: number;
  height?: number;
  ariaLabel: string;
  /** Horizontal reference lines with a label at the right edge. */
  markers?: Array<{ value: number; label: string; stroke: string }>;
}) {
  const [ref, width] = useChartWidth<HTMLDivElement>(640);
  const [hover, setHover] = useState<number | null>(null);
  const n = months.length;
  if (n === 0) return null;

  const all = [
    ...layers.flatMap((l) => [...l.hi, ...l.lo]),
    ...lines.flatMap((l) => l.values),
    ...markers.map((m) => m.value),
    ...(minValue === undefined ? [] : [minValue]),
    ...(maxValue === undefined ? [] : [maxValue]),
  ];
  const ticks = coverTicks(Math.min(...all), Math.max(...all), 4);
  const lo = Math.min(...ticks);
  const hi = Math.max(...ticks);
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) =>
    n === 1 ? PAD.left + plotW / 2 : PAD.left + (i / (n - 1)) * plotW;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * plotH;
  const point = (i: number, v: number) =>
    `${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
  const linePath = (values: number[], step?: boolean) =>
    values
      .map((v, i) =>
        i === 0
          ? `M${point(i, v)}`
          : step
            ? `H${x(i).toFixed(1)}V${y(v).toFixed(1)}`
            : `L${point(i, v)}`,
      )
      .join('');
  const bandPath = (layer: WmwAreaLayer) =>
    `${layer.hi.map((v, i) => `${i ? 'L' : 'M'}${point(i, v)}`).join('')}${layer.lo
      .map((v, i) => `L${point(i, v)}`)
      .reverse()
      .join('')}Z`;
  const step = labelStepFor(width, n);
  const active = hover ?? n - 1;

  function nearest(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    setHover(
      Math.min(
        n - 1,
        Math.max(0, Math.round(((px - PAD.left) / plotW) * (n - 1))),
      ),
    );
  }
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const current = hover ?? n - 1;
    const next =
      event.key === 'ArrowLeft'
        ? Math.max(0, current - 1)
        : event.key === 'ArrowRight'
          ? Math.min(n - 1, current + 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? n - 1
              : null;
    if (event.key === 'Escape') setHover(null);
    if (next !== null) {
      event.preventDefault();
      setHover(next);
    }
  }

  return (
    <div className="space-y-2">
      <div
        ref={ref}
        className="relative"
        tabIndex={0}
        role="group"
        aria-label={ariaLabel}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={ariaLabel}
          className="block max-w-full touch-pan-y"
          onPointerMove={nearest}
          onPointerDown={nearest}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke={
                  tick === 0 && lo < 0 ? 'var(--wmw-muted)' : 'var(--border)'
                }
              />
              <text
                x={PAD.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {formatTick(tick)}
              </text>
            </g>
          ))}
          {layers.map((layer) => (
            <path
              key={layer.key}
              d={bandPath(layer)}
              fill={layer.fill}
              fillOpacity={layer.fillOpacity ?? 1}
            />
          ))}
          {markers.map((m) => (
            <g key={m.label}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(m.value)}
                y2={y(m.value)}
                stroke={m.stroke}
                strokeDasharray="4 3"
              />
              <text
                x={width - PAD.right}
                y={y(m.value) - 4}
                textAnchor="end"
                fontSize={11}
                fill="var(--foreground)"
              >
                {m.label}
              </text>
            </g>
          ))}
          {lines.map((line) => (
            <path
              key={line.key}
              d={linePath(line.values, line.step)}
              fill="none"
              stroke={line.stroke}
              strokeWidth={line.width ?? 2.5}
              strokeDasharray={line.dash}
              strokeLinejoin="round"
            />
          ))}
          {months.map((month, i) =>
            i % step === 0 ? (
              <text
                key={month}
                x={x(i)}
                y={height - 8}
                textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {formatCalendarMonth(month)}
              </text>
            ) : null,
          )}
          <line
            x1={x(active)}
            x2={x(active)}
            y1={PAD.top}
            y2={PAD.top + plotH}
            stroke="var(--foreground)"
            strokeWidth={1}
          />
        </svg>
        {hover !== null ? (
          <div
            className="pointer-events-none absolute top-3 w-52 border border-[var(--border)] bg-[var(--background)] p-3 font-body text-xs shadow-sm"
            style={
              x(active) > width * 0.6
                ? { left: x(active) - 220 }
                : { left: x(active) + 12 }
            }
          >
            <p className="mb-1 font-medium">
              {formatCalendarMonth(months[active]!)}
            </p>
            {rows.map((row) => (
              <p
                key={row.label}
                className="flex justify-between gap-2 text-[var(--wmw-muted)]"
              >
                <span>{row.label}</span>
                <span className="font-mono tabular-nums text-[var(--foreground)]">
                  {row.values[active] === null
                    ? '—'
                    : row.format(row.values[active]!)}
                </span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[wmw.charts.classArea.tableMonth, ...rows.map((r) => r.label)]}
        rows={months.map((m, i) => [
          formatCalendarMonth(m),
          ...rows.map((r) =>
            r.values[i] === null ? '—' : r.format(r.values[i]!),
          ),
        ])}
      />
    </div>
  );
}
