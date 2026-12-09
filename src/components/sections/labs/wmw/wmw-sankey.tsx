'use client';

import { wmw } from '@/data';
import {
  WmwChartTable,
  classColors,
  fillTemplate,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { formatGbp } from '@/lib/wmw/format';
import { WMW_WATERFALL_ORDER } from '@/lib/wmw/waterfall';
import type { WmwFlows } from '@/lib/wmw/analysis';

const NARROW = 560;
const HEIGHT = 340;
const NODE_W = 12;
const LABEL_L = 128;
const LABEL_R = 150;

function clip(text: string, max = 20): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Drivers on the left, holdings on the right; ribbon width is £. */
export function WmwSankey({ flows }: { flows: WmwFlows }) {
  const copy = wmw.analysis;
  const [ref, width] = useChartWidth<HTMLDivElement>(900);
  const drivers = WMW_WATERFALL_ORDER.filter((d) =>
    flows.links.some((l) => l.driver === d),
  );
  const holdingTotals = new Map<string, { name: string; value: number }>();
  for (const link of flows.links) {
    const seen = holdingTotals.get(link.holdingId);
    holdingTotals.set(link.holdingId, {
      name: link.holdingName,
      value: (seen?.value ?? 0) + link.value,
    });
  }
  const holdings = [...holdingTotals.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.value - a.value);
  const driverTotal = (d: string) =>
    flows.links.filter((l) => l.driver === d).reduce((s, l) => s + l.value, 0);
  const total = flows.links.reduce((s, l) => s + l.value, 0);
  const ariaLabel = fillTemplate(copy.flowsAria, {
    amount: formatGbp(flows.netChange),
  });

  const table = (
    <WmwChartTable
      toggleLabel={wmw.charts.tableToggleLabel}
      headers={[copy.tableDriver, copy.tableHolding, copy.tableValue]}
      rows={[
        ...flows.links.map((l) => [
          wmw.charts.waterfall.drivers[l.driver],
          l.holdingName,
          formatGbp(l.value),
        ]),
        ...flows.drags.map((d) => [
          wmw.charts.waterfall.drivers[d.driver],
          d.holdingName,
          formatGbp(d.value),
        ]),
      ]}
    />
  );
  const drag =
    flows.drags.length > 0 ? (
      <p className="font-body text-xs text-[var(--wmw-muted)]">
        {fillTemplate(copy.dragNote, {
          items: flows.drags
            .map(
              (d) =>
                `${d.holdingName} ${wmw.charts.waterfall.drivers[d.driver].toLowerCase()} ${formatGbp(d.value)}`,
            )
            .join(', '),
        })}
      </p>
    ) : null;

  if (total <= 0) {
    return (
      <p className="font-body text-sm text-[var(--wmw-muted)]">{copy.empty}</p>
    );
  }

  if (width < NARROW) {
    // Phone: driver by driver, each with its destinations.
    return (
      <div ref={ref} className="space-y-4">
        {drivers.map((driver, di) => (
          <section
            key={driver}
            className="space-y-1 border-t border-[var(--border)] pt-2"
          >
            <h4 className="flex items-baseline justify-between font-body text-sm font-medium">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5"
                  style={{ background: classColors(di).fill }}
                />
                {wmw.charts.waterfall.drivers[driver]}
              </span>
              <span className="font-mono tabular-nums">
                {formatGbp(driverTotal(driver))}
              </span>
            </h4>
            <ul className="space-y-0.5 font-body text-sm text-[var(--wmw-muted)]">
              {flows.links
                .filter((l) => l.driver === driver)
                .map((l) => (
                  <li key={l.holdingId} className="flex justify-between gap-3">
                    <span className="truncate">{l.holdingName}</span>
                    <span className="font-mono tabular-nums text-[var(--foreground)]">
                      {formatGbp(l.value)}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        {drag}
      </div>
    );
  }

  const gapL = 14;
  const gapR = 10;
  const usable =
    HEIGHT -
    12 -
    Math.max((drivers.length - 1) * gapL, (holdings.length - 1) * gapR);
  const k = usable / total;
  const xL = LABEL_L;
  const xR = width - LABEL_R - NODE_W;

  const leftNodes = new Map<string, { y: number; h: number; off: number }>();
  let y = 6;
  for (const d of drivers) {
    const h = driverTotal(d) * k;
    leftNodes.set(d, { y, h, off: 0 });
    y += h + gapL;
  }
  const rightNodes = new Map<string, { y: number; h: number; off: number }>();
  y = 6;
  for (const h of holdings) {
    const height = h.value * k;
    rightNodes.set(h.id, { y, h: height, off: 0 });
    y += height + gapR;
  }
  const order = (id: string) => holdings.findIndex((h) => h.id === id);
  const ribbons: Array<{ key: string; d: string; fill: string }> = [];
  drivers.forEach((driver, di) => {
    const left = leftNodes.get(driver)!;
    flows.links
      .filter((l) => l.driver === driver)
      .sort((a, b) => order(a.holdingId) - order(b.holdingId))
      .forEach((link) => {
        const right = rightNodes.get(link.holdingId)!;
        const h = link.value * k;
        const y0 = left.y + left.off;
        const y1 = right.y + right.off;
        left.off += h;
        right.off += h;
        const x0 = xL + NODE_W;
        const mx = (x0 + xR) / 2;
        ribbons.push({
          key: `${driver}-${link.holdingId}`,
          fill: classColors(di).fill,
          d: `M${x0} ${y0}C${mx} ${y0} ${mx} ${y1} ${xR} ${y1}V${y1 + h}C${mx} ${y1 + h} ${mx} ${y0 + h} ${x0} ${y0 + h}Z`,
        });
      });
  });

  return (
    <div ref={ref} className="space-y-2">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        className="block max-w-full"
      >
        {ribbons.map((r) => (
          <path key={r.key} d={r.d} fill={r.fill} fillOpacity={0.4} />
        ))}
        {drivers.map((d, di) => {
          const n = leftNodes.get(d)!;
          return (
            <g key={d}>
              <rect
                x={xL}
                y={n.y}
                width={NODE_W}
                height={n.h}
                fill={classColors(di).fill}
              />
              <text
                x={xL - 8}
                y={n.y + n.h / 2 - 2}
                textAnchor="end"
                fontSize={12}
                fontWeight={600}
                fill="var(--foreground)"
              >
                {wmw.charts.waterfall.drivers[d]}
              </text>
              <text
                x={xL - 8}
                y={n.y + n.h / 2 + 13}
                textAnchor="end"
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {formatGbp(driverTotal(d))}
              </text>
            </g>
          );
        })}
        {holdings.map((h) => {
          const n = rightNodes.get(h.id)!;
          return (
            <g key={h.id}>
              <rect
                x={xR}
                y={n.y}
                width={NODE_W}
                height={Math.max(n.h, 1)}
                fill="var(--foreground)"
              />
              <text
                x={xR + NODE_W + 8}
                y={n.y + Math.max(n.h, 1) / 2 - 2}
                fontSize={12}
                fontWeight={600}
                fill="var(--foreground)"
              >
                {clip(h.name)}
              </text>
              <text
                x={xR + NODE_W + 8}
                y={n.y + Math.max(n.h, 1) / 2 + 13}
                fontSize={11}
                fill="var(--wmw-muted)"
              >
                {formatGbp(h.value)}
              </text>
            </g>
          );
        })}
      </svg>
      {drag}
      {table}
    </div>
  );
}
