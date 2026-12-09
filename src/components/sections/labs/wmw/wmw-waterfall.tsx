'use client';

import { wmw } from '@/data';
import {
  WmwChartTable,
  fillTemplate,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { coverTicks } from '@/lib/wmw/chart-scale';
import { formatCalendarMonth, formatGbp } from '@/lib/wmw/format';
import type { WmwWaterfall } from '@/lib/wmw/waterfall';

const NARROW = 460;
const HEIGHT = 264;
const PAD = { left: 80, right: 8, top: 24, bottom: 48 };

function signed(value: number): string {
  const text = formatGbp(Math.abs(value));
  return value > 0 ? `+${text}` : value < 0 ? `−${text}` : text;
}

type Bar = {
  key: string;
  label: string;
  from: number;
  to: number;
  kind: 'total' | 'gain' | 'loss';
  display: string;
};

function buildBars(data: WmwWaterfall): Bar[] {
  const copy = wmw.charts.waterfall;
  const bars: Bar[] = [
    {
      key: 'start',
      label: formatCalendarMonth(data.priorMonth),
      from: 0,
      to: data.start,
      kind: 'total',
      display: formatGbp(data.start),
    },
  ];
  let level = data.start;
  for (const step of data.steps) {
    const next = level + step.value;
    bars.push({
      key: step.driver,
      label: copy.drivers[step.driver],
      from: level,
      to: next,
      kind: step.value >= 0 ? 'gain' : 'loss',
      display: signed(step.value),
    });
    level = next;
  }
  bars.push({
    key: 'end',
    label: formatCalendarMonth(data.month),
    from: 0,
    to: data.end,
    kind: 'total',
    display: formatGbp(data.end),
  });
  return bars;
}

/** Break a label over two lines at its first space so neighbours never collide. */
function splitLabel(label: string): string[] {
  const at = label.indexOf(' ');
  return at === -1 ? [label] : [label.slice(0, at), label.slice(at + 1)];
}

const FILL = {
  total: 'var(--foreground)',
  gain: 'var(--wmw-gain)',
  loss: 'var(--wmw-loss)',
} as const;

/** Net worth bridge from last month to this one, one step per driver. */
export function WmwWaterfallChart({ data }: { data: WmwWaterfall | null }) {
  const copy = wmw.charts.waterfall;
  const [ref, width] = useChartWidth<HTMLDivElement>(560);

  if (!data) {
    return (
      <p className="font-body text-sm text-[var(--wmw-muted)]">
        {copy.unavailable}
      </p>
    );
  }
  const bars = buildBars(data);
  const change = data.end - data.start;
  const description = fillTemplate(copy.description, {
    from: formatCalendarMonth(data.priorMonth),
    to: formatCalendarMonth(data.month),
  });
  const ariaLabel = `${copy.ariaLabel}: ${bars
    .map((b) => `${b.label} ${b.display}`)
    .join(', ')}`;
  const table = (
    <WmwChartTable
      toggleLabel={wmw.charts.tableToggleLabel}
      headers={[copy.tableDriver, copy.tableValue]}
      rows={[
        ...bars.map((b) => [b.label, b.display]),
        [copy.netChange, signed(change)],
      ]}
    />
  );

  const stepLevels = [
    data.start,
    data.end,
    ...bars.slice(1, -1).flatMap((b) => [b.from, b.to]),
  ];
  const lo = Math.min(...stepLevels);
  const hi = Math.max(...stepLevels);
  const span = hi - lo || Math.abs(hi) * 0.1 || 1;
  const ticks = coverTicks(lo - span * 0.35, hi + span * 0.15, 3);
  const dMin = ticks[0]!;
  const dMax = ticks[ticks.length - 1]!;

  if (width < NARROW) {
    // Phone: a list of horizontal bars reads better than a squeezed chart.
    const maxStep = Math.max(...data.steps.map((s) => Math.abs(s.value)), 1);
    return (
      <div ref={ref} className="space-y-3">
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {description}
        </p>
        <ul
          role="img"
          aria-label={ariaLabel}
          className="divide-y divide-[var(--border)] border-t border-[var(--border)]"
        >
          {data.steps.map((step) => (
            <li
              key={step.driver}
              className="flex items-center gap-3 py-2 font-body text-sm"
            >
              <span className="w-32 shrink-0 truncate">
                {copy.drivers[step.driver]}
              </span>
              <span aria-hidden className="relative h-3 min-w-0 flex-1">
                <span className="absolute left-1/2 top-0 h-full w-px bg-[var(--wmw-muted)]" />
                <span
                  className="absolute top-0.5 h-2"
                  style={{
                    background: step.value >= 0 ? FILL.gain : FILL.loss,
                    width: `${(Math.abs(step.value) / maxStep) * 50}%`,
                    left: step.value >= 0 ? '50%' : undefined,
                    right: step.value < 0 ? '50%' : undefined,
                  }}
                />
              </span>
              <span
                className="w-20 shrink-0 text-right font-mono tabular-nums"
                style={{ color: step.value >= 0 ? FILL.gain : FILL.loss }}
              >
                {signed(step.value)}
              </span>
            </li>
          ))}
          <li className="flex justify-between py-2 font-body text-sm font-medium">
            <span>{copy.netChange}</span>
            <span className="font-mono tabular-nums">{signed(change)}</span>
          </li>
        </ul>
        {table}
      </div>
    );
  }

  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + (1 - (v - dMin) / (dMax - dMin)) * plotH;
  const slot = plotW / bars.length;
  const barW = Math.min(44, slot * 0.62);
  const cx = (i: number) => PAD.left + slot * i + slot / 2;

  return (
    <div ref={ref} className="space-y-2">
      <p className="font-body text-xs text-[var(--wmw-muted)]">{description}</p>
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        className="block max-w-full"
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
        {bars.slice(0, -1).map((bar, i) => (
          <line
            key={`c-${bar.key}`}
            x1={cx(i) + barW / 2}
            x2={cx(i + 1) - barW / 2}
            y1={y(bar.to)}
            y2={y(bar.to)}
            stroke="var(--wmw-muted)"
            strokeDasharray="2 2"
          />
        ))}
        {bars.map((bar, i) => {
          const top = y(Math.min(Math.max(bar.from, bar.to), dMax));
          const bottom = y(Math.max(Math.min(bar.from, bar.to), dMin));
          return (
            <g key={bar.key}>
              <rect
                x={cx(i) - barW / 2}
                y={top}
                width={barW}
                height={Math.max(bottom - top, 2)}
                fill={FILL[bar.kind]}
              />
              <text
                x={cx(i)}
                y={top - 6}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill={
                  bar.kind === 'total' ? 'var(--foreground)' : FILL[bar.kind]
                }
              >
                {bar.display}
              </text>
              <text
                x={cx(i)}
                y={HEIGHT - PAD.bottom + 18}
                textAnchor="middle"
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {splitLabel(bar.label).map((line, row) => (
                  <tspan key={line} x={cx(i)} dy={row === 0 ? 0 : 14}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="font-body text-xs text-[var(--wmw-muted)]">
        {copy.axisNote}
      </p>
      {table}
    </div>
  );
}
