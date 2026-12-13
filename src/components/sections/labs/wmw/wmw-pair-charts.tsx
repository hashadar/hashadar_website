'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { wmw } from '@/data';
import {
  WmwChartTable,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { coverTicks } from '@/lib/wmw/chart-scale';
import { formatCalendarMonth, formatGbp } from '@/lib/wmw/format';

const PAD = { left: 80, right: 16, top: 12, bottom: 28 };

export function labelStepFor(width: number, count: number) {
  // Narrow charts label only the first and last point so text never collides.
  if (width < 400) return Math.max(1, count - 1);
  return Math.max(1, Math.ceil(count / Math.max(2, Math.floor(width / 150))));
}

export type WmwBandChartProps = {
  months: string[];
  value: number[];
  debt: number[];
  equity: number[];
  /** `stack` shows debt under equity (property); `lines` shows two lines with the gap shaded. */
  mode: 'stack' | 'lines';
  ariaLabel: string;
  valueLabel: string;
  debtLabel: string;
  equityLabel: string;
};

/** Value, debt and equity on one axis: the gap between the lines is what you own. */
export function WmwBandChart({
  months,
  value,
  debt,
  equity,
  mode,
  ariaLabel,
  valueLabel,
  debtLabel,
  equityLabel,
}: WmwBandChartProps) {
  const [ref, width] = useChartWidth<HTMLDivElement>(640);
  const [hover, setHover] = useState<number | null>(null);
  const height = 260;
  const n = months.length;
  if (n === 0) return null;

  const ticks = coverTicks(0, Math.max(...value, ...debt), 4);
  const dMax = Math.max(...ticks);
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) =>
    n === 1 ? PAD.left + plotW / 2 : PAD.left + (i / (n - 1)) * plotW;
  const y = (v: number) => PAD.top + (1 - v / dMax) * plotH;
  const line = (series: number[]) =>
    series
      .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
      .join('');
  const between = (top: number[], bottom: number[]) =>
    `${line(top)}${bottom
      .map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
      .reverse()
      .join('')}Z`;
  const zeros = months.map(() => 0);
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
      <ul className="flex flex-wrap gap-x-4 gap-y-1 font-body text-xs">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 bg-[var(--foreground)]" />
          {valueLabel}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-2.5"
            style={{
              background:
                mode === 'stack' ? 'var(--wmw-class-4)' : 'var(--wmw-muted)',
            }}
          />
          {debtLabel}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-2.5 bg-[var(--wmw-accent)]"
            style={{ opacity: mode === 'stack' ? 1 : 0.35 }}
          />
          {equityLabel}
        </li>
      </ul>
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
          {mode === 'stack' ? (
            <>
              <path
                d={between(debt, zeros)}
                fill="var(--wmw-class-4)"
                stroke="var(--background)"
              />
              <path
                d={between(value, debt)}
                fill="var(--wmw-accent)"
                stroke="var(--background)"
              />
            </>
          ) : (
            <>
              <path
                d={between(value, debt)}
                fill="var(--wmw-accent)"
                fillOpacity={0.18}
              />
              <path
                d={line(debt)}
                fill="none"
                stroke="var(--wmw-muted)"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            </>
          )}
          <path
            d={line(value)}
            fill="none"
            stroke="var(--foreground)"
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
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
            className="pointer-events-none absolute top-3 w-48 border border-[var(--border)] bg-[var(--background)] p-3 font-body text-xs shadow-sm"
            style={
              x(active) > width * 0.6
                ? { left: x(active) - 204 }
                : { left: x(active) + 12 }
            }
          >
            <p className="mb-1 font-medium">
              {formatCalendarMonth(months[active]!)}
            </p>
            {[
              [valueLabel, value[active]!],
              [debtLabel, debt[active]!],
              [equityLabel, equity[active]!],
            ].map(([label, amount]) => (
              <p
                key={label as string}
                className="flex justify-between gap-2 text-[var(--wmw-muted)]"
              >
                <span>{label}</span>
                <span className="font-mono tabular-nums text-[var(--foreground)]">
                  {formatGbp(amount as number)}
                </span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[
          wmw.charts.classArea.tableMonth,
          valueLabel,
          debtLabel,
          equityLabel,
        ]}
        rows={months.map((m, i) => [
          formatCalendarMonth(m),
          formatGbp(value[i]!),
          formatGbp(debt[i]!),
          formatGbp(equity[i]!),
        ])}
      />
    </div>
  );
}

export type WmwScatterPoint = { x: number; y: number; label: string };

/** One dot per month: value against odometer, with a least-squares slope. */
export function WmwScatter({
  points,
  ariaLabel,
  formatX,
  formatY,
  xHeader,
  yHeader,
}: {
  points: WmwScatterPoint[];
  ariaLabel: string;
  formatX: (v: number) => string;
  formatY: (v: number) => string;
  xHeader: string;
  yHeader: string;
}) {
  const [ref, width] = useChartWidth<HTMLDivElement>(360);
  const height = 190;
  if (points.length < 2) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const xTicks = coverTicks(Math.min(...xs), Math.max(...xs), 3);
  const yTicks = coverTicks(Math.min(...ys), Math.max(...ys), 3);
  const x0 = Math.min(...xTicks),
    x1 = Math.max(...xTicks);
  const y0 = Math.min(...yTicks),
    y1 = Math.max(...yTicks);
  const padL = 76,
    padR = 12,
    padT = 10,
    padB = 28;
  const px = (v: number) =>
    padL + ((v - x0) / (x1 - x0 || 1)) * (width - padL - padR);
  const py = (v: number) =>
    padT + (1 - (v - y0) / (y1 - y0 || 1)) * (height - padT - padB);
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  const sxx = xs.reduce((s, v) => s + (v - meanX) ** 2, 0);
  const slope =
    sxx === 0
      ? 0
      : xs.reduce((s, v, i) => s + (v - meanX) * (ys[i]! - meanY), 0) / sxx;
  const at = (v: number) => meanY + slope * (v - meanX);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs);
  return (
    <div ref={ref} className="space-y-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="block max-w-full"
      >
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line
              x1={padL}
              x2={width - padR}
              y1={py(t)}
              y2={py(t)}
              stroke="var(--border)"
            />
            <text
              x={padL - 8}
              y={py(t) + 4}
              textAnchor="end"
              fontSize={11}
              fill="var(--wmw-muted)"
            >
              {formatY(t)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text
            key={`x${t}`}
            x={px(t)}
            y={height - 8}
            textAnchor={t === x1 ? 'end' : t === x0 ? 'start' : 'middle'}
            fontSize={11}
            fill="var(--wmw-muted)"
          >
            {formatX(t)}
          </text>
        ))}
        <line
          x1={px(minX)}
          y1={py(at(minX))}
          x2={px(maxX)}
          y2={py(at(maxX))}
          stroke="var(--foreground)"
          strokeDasharray="4 3"
        />
        {points.map((p) => (
          <circle
            key={p.label}
            cx={px(p.x)}
            cy={py(p.y)}
            r={3}
            fill="var(--foreground)"
            fillOpacity={0.8}
          />
        ))}
      </svg>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[wmw.charts.classArea.tableMonth, xHeader, yHeader]}
        rows={points.map((p) => [p.label, formatX(p.x), formatY(p.y)])}
      />
    </div>
  );
}

export type WmwBarSeries = {
  key: string;
  label: string;
  fill: string;
  values: number[];
};

/** Stacked bars; positives stack up, negatives stack down from zero. */
export function WmwBarChart({
  labels,
  series,
  ariaLabel,
  average,
  formatValue = formatGbp,
}: {
  labels: string[];
  series: WmwBarSeries[];
  ariaLabel: string;
  average?: number | null;
  formatValue?: (v: number) => string;
}) {
  const [ref, width] = useChartWidth<HTMLDivElement>(360);
  const height = 170;
  const n = labels.length;
  if (n === 0) return null;
  const pos = labels.map((_, i) =>
    series.reduce((s, x) => s + Math.max(x.values[i]!, 0), 0),
  );
  const neg = labels.map((_, i) =>
    series.reduce((s, x) => s + Math.min(x.values[i]!, 0), 0),
  );
  const ticks = coverTicks(
    Math.min(0, ...neg),
    Math.max(0, ...pos, average ?? 0),
    3,
  );
  const lo = Math.min(...ticks),
    hi = Math.max(...ticks);
  const padL = 76,
    padR = 8,
    padT = 10,
    padB = 28;
  const plotW = width - padL - padR;
  const y = (v: number) =>
    padT + (1 - (v - lo) / (hi - lo || 1)) * (height - padT - padB);
  const slot = plotW / n;
  const barW = Math.max(4, Math.min(28, slot * 0.64));
  const step = labelStepFor(width, n);
  return (
    <div ref={ref} className="space-y-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="block max-w-full"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={width - padR}
              y1={y(t)}
              y2={y(t)}
              stroke={t === 0 ? 'var(--wmw-muted)' : 'var(--border)'}
            />
            <text
              x={padL - 8}
              y={y(t) + 4}
              textAnchor="end"
              fontSize={11}
              fill="var(--wmw-muted)"
            >
              {formatValue(t)}
            </text>
          </g>
        ))}
        {labels.map((label, i) => {
          let up = 0,
            down = 0;
          const cx = padL + slot * i + slot / 2;
          return (
            <g key={label}>
              {series.map((s) => {
                const v = s.values[i]!;
                const from = v >= 0 ? up : down;
                const to = from + v;
                if (v >= 0) up = to;
                else down = to;
                return (
                  <rect
                    key={s.key}
                    x={cx - barW / 2}
                    y={y(Math.max(from, to))}
                    width={barW}
                    height={Math.max(
                      Math.abs(y(from) - y(to)),
                      v === 0 ? 0 : 1,
                    )}
                    fill={s.fill}
                  />
                );
              })}
              {i % step === 0 ? (
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
                  fontSize={11}
                  fill="var(--wmw-muted)"
                >
                  {label}
                </text>
              ) : null}
            </g>
          );
        })}
        {average ? (
          <line
            x1={padL}
            x2={width - padR}
            y1={y(average)}
            y2={y(average)}
            stroke="var(--foreground)"
            strokeDasharray="4 3"
          />
        ) : null}
      </svg>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[
          wmw.charts.classArea.tableMonth,
          ...series.map((s) => s.label),
        ]}
        rows={labels.map((label, i) => [
          label,
          ...series.map((s) => formatValue(s.values[i]!)),
        ])}
      />
    </div>
  );
}

/** Single line with a table fallback; sized to its column. */
export function WmwLineChart({
  points,
  ariaLabel,
  formatValue,
  valueHeader,
}: {
  points: Array<{ label: string; value: number }>;
  ariaLabel: string;
  formatValue: (v: number) => string;
  valueHeader: string;
}) {
  const [ref, width] = useChartWidth<HTMLDivElement>(360);
  const height = 170;
  const n = points.length;
  if (n === 0) return null;
  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.1 || Math.abs(hi) * 0.05 || 1;
  const ticks = coverTicks(lo - pad, hi + pad, 3);
  const dMin = Math.min(...ticks);
  const dMax = Math.max(...ticks);
  const padL = 76,
    padR = 12,
    padT = 10,
    padB = 28;
  const x = (i: number) =>
    n === 1
      ? padL + (width - padL - padR) / 2
      : padL + (i / (n - 1)) * (width - padL - padR);
  const y = (v: number) =>
    padT + (1 - (v - dMin) / (dMax - dMin || 1)) * (height - padT - padB);
  const path = points
    .map(
      (p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`,
    )
    .join('');
  const step = labelStepFor(width, n);
  const lastPoint = points[n - 1]!;
  return (
    <div ref={ref} className="space-y-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="block max-w-full"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={width - padR}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--border)"
            />
            <text
              x={padL - 8}
              y={y(t) + 4}
              textAnchor="end"
              fontSize={11}
              fill="var(--wmw-muted)"
            >
              {formatValue(t)}
            </text>
          </g>
        ))}
        <path
          d={path}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <circle
          cx={x(n - 1)}
          cy={y(lastPoint.value)}
          r={3.5}
          fill="var(--foreground)"
        />
        {points.map((p, i) =>
          i % step === 0 ? (
            <text
              key={p.label}
              x={x(i)}
              y={height - 8}
              textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
              fontSize={11}
              fill="var(--wmw-muted)"
            >
              {p.label}
            </text>
          ) : null,
        )}
      </svg>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[wmw.charts.classArea.tableMonth, valueHeader]}
        rows={points.map((p) => [p.label, formatValue(p.value)])}
      />
    </div>
  );
}
