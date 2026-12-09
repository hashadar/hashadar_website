/**
 * Analysis views derived from a Snapshot: flows (what drove the last year),
 * a month-by-holding change grid, and per-holding series for small multiples.
 */

import { computeNetWorth } from '@/lib/wmw/net-worth';
import { listHoldings } from '@/lib/wmw/selection';
import {
  WMW_WATERFALL_ORDER,
  monthDriverDeltas,
  type WmwWaterfallDriver,
} from '@/lib/wmw/waterfall';
import type { CalendarMonth, WmwSnapshot } from '@/lib/wmw/types';

function holdingOwners(snapshot: WmwSnapshot) {
  const holdings = listHoldings(snapshot);
  const byAccount = new Map<string, (typeof holdings)[number]>();
  for (const holding of holdings) {
    for (const id of holding.accountIds) byAccount.set(id, holding);
  }
  return { holdings, byAccount };
}

export type WmwFlowLink = {
  driver: WmwWaterfallDriver;
  holdingId: string;
  holdingName: string;
  /** Always positive; negatives are reported in `drags`. */
  value: number;
};

export type WmwFlows = {
  from: CalendarMonth;
  to: CalendarMonth;
  links: WmwFlowLink[];
  /** Negative driver/holding pairs a Sankey cannot draw (for example depreciation). */
  drags: Array<{
    driver: WmwWaterfallDriver;
    holdingName: string;
    value: number;
  }>;
  /** Sum of every driver, positive and negative: the Net Worth change over the window. */
  netChange: number;
};

/** Net Worth change over up to `window` months ending at `endMonth` (default latest). */
export function buildWmwFlows(
  snapshot: WmwSnapshot,
  window = 12,
  endMonth?: CalendarMonth | null,
): WmwFlows | null {
  const months = computeNetWorth(snapshot).months;
  const endIdx = endMonth
    ? months.findIndex((m) => m.month === endMonth)
    : months.length - 1;
  if (endIdx <= 0) return null;
  const startIdx = Math.max(0, endIdx - window);
  const { byAccount } = holdingOwners(snapshot);

  const totals = new Map<string, WmwFlowLink>();
  for (let i = startIdx + 1; i <= endIdx; i++) {
    for (const delta of monthDriverDeltas(snapshot, months, i)) {
      const holding = byAccount.get(delta.accountId);
      const id = holding?.id ?? delta.accountId;
      const key = `${delta.driver}|${id}`;
      const seen = totals.get(key);
      if (seen) seen.value += delta.value;
      else {
        totals.set(key, {
          driver: delta.driver,
          holdingId: id,
          holdingName: holding?.name ?? delta.accountId,
          value: delta.value,
        });
      }
    }
  }
  const order = (d: WmwWaterfallDriver) => WMW_WATERFALL_ORDER.indexOf(d);
  const all = [...totals.values()]
    .filter((l) => Math.abs(l.value) >= 0.005)
    .sort(
      (a, b) =>
        order(a.driver) - order(b.driver) ||
        a.holdingName.localeCompare(b.holdingName),
    );
  return {
    from: months[startIdx]!.month,
    to: months[endIdx]!.month,
    links: all.filter((l) => l.value > 0),
    drags: all
      .filter((l) => l.value < 0)
      .map((l) => ({
        driver: l.driver,
        holdingName: l.holdingName,
        value: l.value,
      })),
    netChange: all.reduce((sum, l) => sum + l.value, 0),
  };
}

export type WmwHeatmapRow = {
  id: string;
  name: string;
  class: string;
  /** Change in the holding's net contribution, one per month. */
  cells: number[];
  total: number;
};

export type WmwHeatmap = {
  months: CalendarMonth[];
  rows: WmwHeatmapRow[];
  net: number[];
  netTotal: number;
  /** Largest absolute cell, for colour scaling. */
  maxAbs: number;
};

/** Month-on-month change per holding over the last `window` months. */
export function buildWmwHeatmap(
  snapshot: WmwSnapshot,
  window = 12,
): WmwHeatmap | null {
  const months = computeNetWorth(snapshot).months;
  if (months.length < 2) return null;
  const startIdx = Math.max(1, months.length - window);
  const { holdings, byAccount } = holdingOwners(snapshot);
  const idx = months.slice(startIdx).map((_, k) => startIdx + k);

  const contribution = (monthIndex: number) => {
    const out = new Map<string, number>();
    for (const row of months[monthIndex]!.byAccount) {
      const id = byAccount.get(row.accountId)?.id ?? row.accountId;
      out.set(id, (out.get(id) ?? 0) + row.contribution);
    }
    return out;
  };
  const series = new Map(
    [...new Set([startIdx - 1, ...idx])].map((i) => [i, contribution(i)]),
  );

  const rows: WmwHeatmapRow[] = holdings
    .map((holding) => {
      const cells = idx.map(
        (i) =>
          (series.get(i)!.get(holding.id) ?? 0) -
          (series.get(i - 1)!.get(holding.id) ?? 0),
      );
      return {
        id: holding.id,
        name: holding.name,
        class: holding.class,
        cells,
        total: cells.reduce((a, b) => a + b, 0),
      };
    })
    .filter((row) => row.cells.some((c) => c !== 0))
    .sort((a, b) => Math.abs(b.total) - Math.abs(a.total));

  const net = idx.map((_, k) =>
    rows.reduce((sum, row) => sum + row.cells[k]!, 0),
  );
  return {
    months: idx.map((i) => months[i]!.month),
    rows,
    net,
    netTotal: net.reduce((a, b) => a + b, 0),
    maxAbs: Math.max(0, ...rows.flatMap((r) => r.cells.map(Math.abs))),
  };
}

export type WmwHoldingSeries = {
  id: string;
  name: string;
  class: string;
  months: CalendarMonth[];
  values: number[];
  latest: number;
  /** Change over the last 12 months as a share of the value then; null when it was 0. */
  change12m: number | null;
};

/** Per-holding net contribution history (last `window` months) plus a total. */
export function buildWmwHoldingSeries(
  snapshot: WmwSnapshot,
  window = 36,
): { holdings: WmwHoldingSeries[]; total: WmwHoldingSeries | null } {
  const all = computeNetWorth(snapshot).months;
  const months = all.slice(-window);
  if (months.length === 0) return { holdings: [], total: null };
  const { holdings, byAccount } = holdingOwners(snapshot);

  const make = (
    id: string,
    name: string,
    cls: string,
    valueAt: (i: number) => number,
  ) => {
    const values = months.map((_, i) => valueAt(i));
    const latest = values[values.length - 1]!;
    const before = values.length > 12 ? values[values.length - 13]! : null;
    return {
      id,
      name,
      class: cls,
      months: months.map((m) => m.month),
      values,
      latest,
      change12m: before === null || before === 0 ? null : latest / before - 1,
    };
  };

  const series = holdings
    .map((h) =>
      make(h.id, h.name, h.class, (i) =>
        months[i]!.byAccount.filter(
          (row) => byAccount.get(row.accountId)?.id === h.id,
        ).reduce((sum, row) => sum + row.contribution, 0),
      ),
    )
    .filter((s) => s.values.some((v) => v !== 0))
    .sort((a, b) => Math.abs(b.latest) - Math.abs(a.latest));
  return {
    holdings: series,
    total: make('__total', '', '', (i) => months[i]!.total),
  };
}
