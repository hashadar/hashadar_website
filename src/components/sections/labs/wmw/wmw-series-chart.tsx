'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';
import { niceTicks } from '@/lib/wmw/chart-scale';
import { cn } from '@/lib/utils';

export type WmwSeriesChartPoint = {
  label: string;
  value: number;
};

export type WmwSeriesChartProps = {
  points: WmwSeriesChartPoint[];
  ariaLabel: string;
  /** Axis tick labels (keep short). */
  formatValue: (value: number) => string;
  /** Hover tooltip; defaults to formatValue. */
  formatHoverValue?: (value: number) => string;
  /** Compact charts suit Account detail; default is taller Overview-style. */
  size?: 'default' | 'compact';
  /** Index of a point to mark permanently (for example the selected month). */
  markerIndex?: number | null;
  /** Label for the data-table fallback toggle; defaults to "View as table". */
  tableToggleLabel?: string;
  /** Column headers for the data-table fallback. */
  tableHeaders?: [string, string];
  className?: string;
};

const DEFAULT_WIDTH = 640;
const MIN_WIDTH = 240;
const HEIGHT_DEFAULT = 220;
const HEIGHT_COMPACT = 180;
const PAD_LEFT = 64;
const PAD_RIGHT = 20;
const PAD_TOP = 14;
const PAD_BOTTOM = 28;
/** User units — scales with the viewBox (CSS px would look oversized when the SVG stretches). */
const AXIS_FONT_SIZE = 11;

export function WmwSeriesChart({
  points,
  ariaLabel,
  formatValue,
  formatHoverValue,
  size = 'default',
  markerIndex = null,
  tableToggleLabel = 'View as table',
  tableHeaders = ['Period', 'Value'],
  className,
}: WmwSeriesChartProps) {
  const hoverValue = formatHoverValue ?? formatValue;
  const prefersReducedMotion = usePrefersReducedMotion();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const tableId = useId();
  const figureRef = useRef<HTMLElement | null>(null);
  // Draw at the real rendered width so axis text stays a readable size on phones.
  const [chartWidth, setWidth] = useState(DEFAULT_WIDTH);
  useEffect(() => {
    const el = figureRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0);
      if (next >= MIN_WIDTH) setWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const height = size === 'compact' ? HEIGHT_COMPACT : HEIGHT_DEFAULT;

  if (points.length === 0) {
    return null;
  }

  const values = points.map((p) => p.value);
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  // Pad the domain so the series is not crushed against the plot edges.
  const pad =
    dataMin === dataMax
      ? Math.abs(dataMin) * 0.08 || 1
      : (dataMax - dataMin) * 0.12;
  // Keep an all-positive series above zero rather than padding into negatives.
  const min = dataMin >= 0 ? Math.max(0, dataMin - pad) : dataMin - pad;
  const max = dataMax + pad;
  const ticks = niceTicks(min, max);
  const domainMin = Math.min(...ticks, min);
  const domainMax = Math.max(...ticks, max);
  const span = domainMax - domainMin || 1;
  const plotWidth = chartWidth - PAD_LEFT - PAD_RIGHT;
  const plotHeight = height - PAD_TOP - PAD_BOTTOM;
  const plotBottom = PAD_TOP + plotHeight;

  const yFor = (value: number) =>
    PAD_TOP + (1 - (value - domainMin) / span) * plotHeight;

  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? PAD_LEFT + plotWidth / 2
        : PAD_LEFT + (index / (points.length - 1)) * plotWidth;
    return { ...point, x, y: yFor(point.value), index };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${plotBottom.toFixed(1)}` +
    ` L ${coords[0]!.x.toFixed(1)} ${plotBottom.toFixed(1)} Z`;

  const maxLabels = Math.max(2, Math.floor(chartWidth / 90));
  const labelStep = Math.max(1, Math.ceil(points.length / maxLabels));
  const hovered = hoverIndex === null ? null : coords[hoverIndex];
  const marked =
    markerIndex === null || markerIndex === undefined
      ? null
      : (coords[markerIndex] ?? null);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = points.length - 1;
    const current = hoverIndex ?? last;
    let next: number | null = null;
    if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    else if (event.key === 'ArrowRight') next = Math.min(last, current + 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else if (event.key === 'Escape') {
      setHoverIndex(null);
      return;
    }
    if (next !== null) {
      event.preventDefault();
      setHoverIndex(next);
    }
  }

  return (
    <figure
      className={cn('relative w-full', className)}
      onMouseLeave={() => setHoverIndex(null)}
    >
      <div
        tabIndex={0}
        role="group"
        aria-label={`${ariaLabel}. Use the left and right arrow keys to read each point.`}
        onKeyDown={handleKeyDown}
        onBlur={() => setHoverIndex(null)}
        className="rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        <svg
          viewBox={`0 0 ${chartWidth} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="block h-auto w-full text-[var(--wmw-accent)]"
          role="img"
          aria-label={ariaLabel}
        >
          {ticks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={chartWidth - PAD_RIGHT}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={PAD_LEFT - 6}
                  y={y + 2.5}
                  textAnchor="end"
                  className="fill-[var(--wmw-muted)]"
                  fontSize={AXIS_FONT_SIZE}
                >
                  {formatValue(tick)}
                </text>
              </g>
            );
          })}

          <line
            x1={PAD_LEFT}
            y1={PAD_TOP}
            x2={PAD_LEFT}
            y2={plotBottom}
            stroke="var(--border)"
            strokeWidth={1}
          />
          <line
            x1={PAD_LEFT}
            y1={plotBottom}
            x2={chartWidth - PAD_RIGHT}
            y2={plotBottom}
            stroke="var(--border)"
            strokeWidth={1}
          />

          <motion.path
            d={areaPath}
            fill="currentColor"
            fillOpacity={0.08}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={
              prefersReducedMotion ? { duration: 0 } : { duration: 0.5 }
            }
          />
          <motion.path
            d={linePath}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={
              prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }
            }
            animate={{ pathLength: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.7, ease: 'easeOut' }
            }
          />

          {coords.map((c) => (
            <g key={`${c.label}-${c.index}`}>
              <circle
                cx={c.x}
                cy={c.y}
                r={hoverIndex === c.index ? 5 : 3.5}
                fill="var(--background)"
                stroke="currentColor"
                strokeWidth={2}
              />
              <rect
                x={c.x - Math.max(plotWidth / points.length / 2, 8)}
                y={PAD_TOP}
                width={Math.max(plotWidth / points.length, 16)}
                height={plotHeight}
                fill="transparent"
                onPointerEnter={() => setHoverIndex(c.index)}
                onPointerDown={() => setHoverIndex(c.index)}
                style={{ cursor: 'crosshair', touchAction: 'pan-y' }}
              />
              {((c.index % labelStep === 0 &&
                coords.length - 1 - c.index >= Math.ceil(labelStep / 2)) ||
                c.index === coords.length - 1) && (
                <text
                  x={c.x}
                  y={height - 8}
                  textAnchor={
                    c.index === coords.length - 1 && coords.length > 1
                      ? 'end'
                      : 'middle'
                  }
                  className="fill-[var(--wmw-muted)]"
                  fontSize={AXIS_FONT_SIZE}
                >
                  {c.label}
                </text>
              )}
            </g>
          ))}

          {marked ? (
            <line
              x1={marked.x}
              y1={PAD_TOP}
              x2={marked.x}
              y2={plotBottom}
              stroke="var(--wmw-muted)"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          ) : null}

          {hovered ? (
            <line
              x1={hovered.x}
              y1={PAD_TOP}
              x2={hovered.x}
              y2={plotBottom}
              stroke="color-mix(in oklab, var(--primary) 45%, transparent)"
              strokeWidth={1}
            />
          ) : null}
        </svg>
      </div>

      <p className="sr-only" aria-live="polite">
        {hovered ? `${hovered.label}: ${hoverValue(hovered.value)}` : ''}
      </p>

      {hovered ? (
        <div
          className="pointer-events-none absolute z-10 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 shadow-sm"
          style={{
            left: `${(hovered.x / chartWidth) * 100}%`,
            top: `${(hovered.y / height) * 100}%`,
            transform: 'translate(-50%, calc(-100% - 8px))',
          }}
          role="tooltip"
        >
          <p className="font-body text-xs text-[var(--wmw-muted)]">
            {hovered.label}
          </p>
          <p className="font-mono text-sm font-medium tabular-nums text-[var(--foreground)]">
            {hoverValue(hovered.value)}
          </p>
        </div>
      ) : null}
      <details className="mt-1 font-body text-xs text-[var(--wmw-muted)]">
        <summary className="cursor-pointer select-none py-1 hover:text-[var(--foreground)]">
          {tableToggleLabel}
        </summary>
        <div className="max-h-56 overflow-auto">
          <table id={tableId} className="w-full text-left">
            <thead>
              <tr>
                <th scope="col" className="py-1 pr-2 font-medium">
                  {tableHeaders[0]}
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  {tableHeaders[1]}
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((point, index) => (
                <tr key={`${point.label}-${index}`}>
                  <td className="py-0.5 pr-2">{point.label}</td>
                  <td className="py-0.5 text-right font-mono tabular-nums text-[var(--foreground)]">
                    {hoverValue(point.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
