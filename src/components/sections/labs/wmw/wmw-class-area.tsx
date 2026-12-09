'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { wmw } from '@/data';
import {
  WmwChartTable,
  classColors,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { coverTicks } from '@/lib/wmw/chart-scale';
import { buildClassStack } from '@/lib/wmw/class-stack';
import { formatCalendarMonth, formatGbp } from '@/lib/wmw/format';
import type { WmwClassHistoryPoint } from '@/lib/wmw/overview-view';

const HEIGHT = 280;
const PAD = { left: 80, right: 16, top: 12, bottom: 28 };

export type WmwClassAreaProps = {
  history: WmwClassHistoryPoint[];
  /** Month to mark permanently (the selected month). */
  markerMonth?: string | null;
  /** Colour slot per class name, shared with the Treemap. */
  colorIndexByClass: ReadonlyMap<string, number>;
};

/** Stacked area of net worth by asset class; the top edge is total net worth. */
export function WmwClassArea({
  history,
  markerMonth = null,
  colorIndexByClass,
}: WmwClassAreaProps) {
  const copy = wmw.charts.classArea;
  const [ref, width] = useChartWidth<HTMLDivElement>(640);
  const [hover, setHover] = useState<number | null>(null);

  if (history.length === 0) return null;
  const stack = buildClassStack(history);
  const n = stack.months.length;
  const ticks = coverTicks(stack.min, stack.max, 4);
  const dMin = Math.min(...ticks, stack.min);
  const dMax = Math.max(...ticks, stack.max);
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) =>
    n === 1 ? PAD.left + plotW / 2 : PAD.left + (i / (n - 1)) * plotW;
  const y = (v: number) =>
    PAD.top + (1 - (v - dMin) / (dMax - dMin || 1)) * plotH;

  const pathFor = (upper: number[], lower: number[]) => {
    const top = upper.map(
      (v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`,
    );
    const bottom = lower
      .map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
      .reverse();
    return `${top.join('')}${bottom.join('')}Z`;
  };

  const labelStep = Math.max(
    1,
    Math.ceil(n / Math.max(2, Math.floor(width / 150))),
  );
  const markerIndex = markerMonth ? stack.months.indexOf(markerMonth) : -1;
  const active = hover ?? (markerIndex >= 0 ? markerIndex : n - 1);
  const totalAt = (i: number) =>
    stack.bands.reduce((sum, band) => sum + band.values[i]!, 0);

  function nearest(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const index = Math.round(((px - PAD.left) / plotW) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, index)));
  }
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const current = hover ?? n - 1;
    let next: number | null = null;
    if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    else if (event.key === 'ArrowRight') next = Math.min(n - 1, current + 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = n - 1;
    else if (event.key === 'Escape') {
      setHover(null);
      return;
    }
    if (next !== null) {
      event.preventDefault();
      setHover(next);
    }
  }

  const tipOnLeft = x(active) > width * 0.6;

  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 font-body text-xs text-[var(--foreground)]">
        {[...stack.bands].reverse().map((band) => (
          <li key={band.class} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-2.5 w-2.5"
              style={{
                background: classColors(colorIndexByClass.get(band.class) ?? 0)
                  .fill,
              }}
            />
            {band.class}
          </li>
        ))}
      </ul>
      <div
        ref={ref}
        className="relative"
        tabIndex={0}
        role="group"
        aria-label={copy.ariaLabel}
        onKeyDown={onKey}
        onBlur={() => setHover(null)}
      >
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img"
          aria-label={copy.ariaLabel}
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
                stroke="var(--border)"
              />
              <text
                x={PAD.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {formatGbp(tick)}
              </text>
            </g>
          ))}
          {stack.bands.map((band) => (
            <path
              key={band.class}
              d={pathFor(band.upper, band.lower)}
              fill={classColors(colorIndexByClass.get(band.class) ?? 0).fill}
              stroke="var(--background)"
              strokeWidth={1}
            />
          ))}
          {stack.months.map((month, i) =>
            i % labelStep === 0 ? (
              <text
                key={month}
                x={x(i)}
                y={HEIGHT - 8}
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
              tipOnLeft ? { left: x(active) - 216 } : { left: x(active) + 12 }
            }
          >
            <p className="mb-1 flex justify-between font-medium text-[var(--foreground)]">
              <span>{formatCalendarMonth(stack.months[active]!)}</span>
              <span className="font-mono tabular-nums">
                {formatGbp(totalAt(active))}
              </span>
            </p>
            <ul className="space-y-0.5">
              {[...stack.bands].reverse().map((band) => (
                <li
                  key={band.class}
                  className="flex justify-between gap-2 text-[var(--wmw-muted)]"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="h-2 w-2"
                      style={{
                        background: classColors(
                          colorIndexByClass.get(band.class) ?? 0,
                        ).fill,
                      }}
                    />
                    {band.class}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--foreground)]">
                    {formatGbp(band.values[active]!)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {formatCalendarMonth(stack.months[active]!)}:{' '}
        {formatGbp(totalAt(active))}
      </p>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[
          copy.tableMonth,
          ...stack.bands.map((b) => b.class),
          copy.tableTotal,
        ]}
        rows={stack.months.map((month, i) => [
          formatCalendarMonth(month),
          ...stack.bands.map((b) => formatGbp(b.values[i]!)),
          formatGbp(totalAt(i)),
        ])}
      />
    </div>
  );
}
