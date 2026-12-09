/** Stack Class history for an area chart; negatives stack below zero. */

import type { WmwClassHistoryPoint } from '@/lib/wmw/overview-view';

export type WmwClassBand = {
  class: string;
  values: number[];
  lower: number[];
  upper: number[];
};

export type WmwClassStack = {
  months: string[];
  bands: WmwClassBand[];
  min: number;
  max: number;
};

/** Largest Class (by latest value) sits at the bottom of the stack. */
export function buildClassStack(
  history: WmwClassHistoryPoint[],
): WmwClassStack {
  const months = history.map((p) => p.month);
  const classes = new Set<string>();
  for (const point of history)
    for (const row of point.byClass) classes.add(row.class);
  const latest = history[history.length - 1];
  const latestValue = (name: string) =>
    latest?.byClass.find((row) => row.class === name)?.contribution ?? 0;
  const ordered = [...classes].sort(
    (a, b) => latestValue(b) - latestValue(a) || a.localeCompare(b),
  );

  const pos = months.map(() => 0);
  const neg = months.map(() => 0);
  let min = 0;
  let max = 0;
  const bands = ordered.map((name) => {
    const values = history.map(
      (p) => p.byClass.find((row) => row.class === name)?.contribution ?? 0,
    );
    const lower: number[] = [];
    const upper: number[] = [];
    values.forEach((value, i) => {
      if (value >= 0) {
        lower.push(pos[i]!);
        pos[i]! += value;
        upper.push(pos[i]!);
      } else {
        upper.push(neg[i]!);
        neg[i]! += value;
        lower.push(neg[i]!);
      }
      max = Math.max(max, pos[i]!);
      min = Math.min(min, neg[i]!);
    });
    return { class: name, values, lower, upper };
  });
  return { months, bands, min, max };
}
