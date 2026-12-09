import { describe, expect, it } from 'vitest';
import { buildChartsSnapshot } from '@/lib/wmw/charts-lib.test-helpers';
import { buildClassStack } from '@/lib/wmw/class-stack';
import { buildWmwOverviewView } from '@/lib/wmw/overview-view';
import { buildPairAnalytics } from '@/lib/wmw/pair-analytics';
import {
  applyExclusions,
  excludedForPreset,
  listHoldings,
  matchPreset,
  sanitiseExclusions,
} from '@/lib/wmw/selection';
import { squarify } from '@/lib/wmw/treemap';
import { buildWmwWaterfall } from '@/lib/wmw/waterfall';
import { computeNetWorth } from '@/lib/wmw/net-worth';

describe('selection', () => {
  const snapshot = buildChartsSnapshot();
  const holdings = listHoldings(snapshot);

  it('lists a pair as one holding', () => {
    expect(holdings.map((h) => h.id).sort()).toEqual(
      ['BROKER', 'CAR', 'CASH', 'COIN', 'HOME'].sort(),
    );
    expect(holdings.find((h) => h.id === 'CAR')!.accountIds).toEqual(['CAR', 'CAR_LOAN']);
  });

  it('maps presets to exclusions', () => {
    expect(excludedForPreset(holdings, 'all')).toEqual([]);
    expect(excludedForPreset(holdings, 'exCrypto')).toEqual(['COIN']);
    expect(excludedForPreset(holdings, 'exProperty')).toEqual(['HOME']);
    expect(excludedForPreset(holdings, 'liquid').sort()).toEqual(['BROKER', 'CAR', 'COIN', 'HOME']);
    expect(excludedForPreset(holdings, 'investable').sort()).toEqual(['CAR', 'CASH', 'HOME']);
  });

  it('recognises the active preset', () => {
    expect(matchPreset(holdings, new Set(['COIN']))).toBe('exCrypto');
    expect(matchPreset(holdings, new Set())).toBe('all');
    expect(matchPreset(holdings, new Set(['CASH']))).toBeNull();
  });

  it('drops unknown ids', () => {
    expect([...sanitiseExclusions(holdings, ['COIN', 'NOPE'])]).toEqual(['COIN']);
  });

  it('removes both legs of an excluded pair and recomputes net worth', () => {
    const full = computeNetWorth(snapshot).headline!.total;
    const without = applyExclusions(snapshot, new Set(['CAR']));
    expect(without.accounts.some((a) => a.accountId === 'CAR_LOAN')).toBe(false);
    expect(without.balances.some((b) => b.accountId === 'CAR_LOAN')).toBe(false);
    expect(computeNetWorth(without).headline!.total).toBe(full - (45000 - 35000));
    expect(applyExclusions(snapshot, new Set())).toBe(snapshot);
  });
});

describe('buildWmwWaterfall', () => {
  const snapshot = buildChartsSnapshot();

  it('is null for the first month or an unknown month', () => {
    expect(buildWmwWaterfall(snapshot, '2026-01')).toBeNull();
    expect(buildWmwWaterfall(snapshot, '2030-01')).toBeNull();
  });

  it('splits investable change into contributions and market', () => {
    const wf = buildWmwWaterfall(snapshot, '2026-03')!;
    const step = (d: string) => wf.steps.find((s) => s.driver === d)?.value;
    // Brokerage +1300 (500 in, 100 out = 400 contributed); crypto -200 market.
    expect(step('contributions')).toBe(400);
    expect(step('market')).toBe(1300 - 400 + -200);
    expect(step('cash')).toBe(100);
    expect(step('debt')).toBe(1000 + 1000);
    expect(step('revaluation')).toBe(-1000 + 5000);
  });

  it('steps always sum to the month change', () => {
    for (const month of ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06']) {
      const wf = buildWmwWaterfall(snapshot, month)!;
      const sum = wf.steps.reduce((s, x) => s + x.value, 0);
      expect(wf.start + sum).toBeCloseTo(wf.end, 6);
    }
  });

  it('works on a filtered snapshot', () => {
    const filtered = applyExclusions(snapshot, new Set(['HOME', 'CAR']));
    const wf = buildWmwWaterfall(filtered, '2026-03')!;
    expect(wf.steps.map((s) => s.driver)).toEqual(['contributions', 'market', 'cash']);
  });
});

describe('squarify', () => {
  it('fills the box exactly and keeps tiles inside it', () => {
    const tiles = squarify(
      [
        { id: 'a', value: 148 },
        { id: 'b', value: 118.5 },
        { id: 'c', value: 96.3 },
        { id: 'd', value: 41 },
        { id: 'e', value: 20.5 },
        { id: 'f', value: 8.2 },
      ],
      556,
      250,
    );
    expect(tiles).toHaveLength(6);
    const area = tiles.reduce((s, t) => s + t.w * t.h, 0);
    expect(area).toBeCloseTo(556 * 250, 3);
    for (const t of tiles) {
      expect(t.x).toBeGreaterThanOrEqual(-1e-9);
      expect(t.y).toBeGreaterThanOrEqual(-1e-9);
      expect(t.x + t.w).toBeLessThanOrEqual(556 + 1e-6);
      expect(t.y + t.h).toBeLessThanOrEqual(250 + 1e-6);
    }
    // Area is proportional to value.
    const a = tiles.find((t) => t.id === 'a')!;
    expect((a.w * a.h) / (556 * 250)).toBeCloseTo(148 / 432.5, 6);
  });

  it('skips non-positive values and handles empty input', () => {
    expect(squarify([{ id: 'x', value: -5 }, { id: 'y', value: 0 }], 100, 100)).toEqual([]);
    expect(squarify([{ id: 'x', value: 1 }], 100, 50)).toEqual([
      { id: 'x', value: 1, x: 0, y: 0, w: 100, h: 50 },
    ]);
  });
});

describe('buildClassStack', () => {
  it('stacks classes with the largest at the bottom', () => {
    const view = buildWmwOverviewView(buildChartsSnapshot());
    const stack = buildClassStack(view.classHistory);
    expect(stack.months).toHaveLength(6);
    expect(stack.bands[0]!.class).toBe('Property');
    const lastTotal = view.history[5]!.total;
    expect(stack.bands[stack.bands.length - 1]!.upper[5]).toBeCloseTo(lastTotal, 6);
    expect(stack.max).toBeCloseTo(lastTotal, 6);
  });
});

describe('buildPairAnalytics', () => {
  const snapshot = buildChartsSnapshot();

  it('returns null for unknown pairs', () => {
    expect(buildPairAnalytics(snapshot, 'NOPE')).toBeNull();
  });

  it('derives vehicle metrics', () => {
    const a = buildPairAnalytics(snapshot, 'PAIR_CAR')!;
    expect(a.kind).toBe('vehicle');
    expect(a.value).toEqual([50000, 49000, 48000, 47000, 46000, 45000]);
    expect(a.equity[5]).toBe(10000);
    expect(a.ltv[0]).toBeCloseTo(0.8);
    expect(a.retained[5]).toBeCloseTo(0.9);
    expect(a.milesDriven).toBe(5000);
    expect(a.depreciationPerMile).toBeCloseTo(1);
    expect(a.valueLostPerMonth).toBe(1000);
    expect(a.paydownAveragePerMonth).toBe(1000);
    expect(a.repaidShare).toBeCloseTo(0.125);
    expect(a.monthsToClear).toBe(35);
    expect(a.paydown.every((p) => p.value === 1000)).toBe(true);
  });

  it('derives property metrics, quarters and milestones', () => {
    const a = buildPairAnalytics(snapshot, 'PAIR_HOME')!;
    expect(a.kind).toBe('property');
    expect(a.attribution).toEqual([{ month: '2026-06', paydown: 3000, price: 5000 }]);
    // Equity opens at £50k, so only the LTV 80% line is crossed later.
    expect(a.milestones).toEqual([{ month: '2026-05', kind: 'ltv', threshold: 0.8 }]);
  });
});

describe('coverTicks', () => {
  it('always spans the data range', async () => {
    const { coverTicks } = await import('@/lib/wmw/chart-scale');
    for (const [lo, hi] of [[0, 70_000], [0, 352_220], [-9_000, 27_000], [0.58, 0.89]] as const) {
      const ticks = coverTicks(lo, hi, 4);
      expect(Math.min(...ticks)).toBeLessThanOrEqual(lo + 1e-9);
      expect(Math.max(...ticks)).toBeGreaterThanOrEqual(hi - 1e-9);
    }
  });
});

import { buildWmwFlows, buildWmwHeatmap, buildWmwHoldingSeries } from '@/lib/wmw/analysis';

describe('analysis views', () => {
  const snapshot = buildChartsSnapshot();

  it('flows add up to the net worth change over the window', () => {
    const flows = buildWmwFlows(snapshot, 12)!;
    const nw = computeNetWorth(snapshot).months;
    expect(flows.from).toBe('2026-01');
    expect(flows.to).toBe('2026-06');
    expect(flows.netChange).toBeCloseTo(nw[5]!.total - nw[0]!.total, 6);
    const drawn = flows.links.reduce((s, l) => s + l.value, 0);
    const dragged = flows.drags.reduce((s, d) => s + d.value, 0);
    expect(drawn + dragged).toBeCloseTo(flows.netChange, 6);
    // Car depreciation is a drag; the car loan paydown is drawn.
    expect(flows.drags.some((d) => d.holdingName === 'CAR' && d.driver === 'revaluation')).toBe(true);
    expect(flows.links.some((l) => l.driver === 'debt' && l.holdingName === 'CAR')).toBe(true);
    expect(buildWmwFlows(snapshot, 12, '2026-01')).toBeNull();
  });

  it('heatmap rows sum to the same net change as the flows', () => {
    const map = buildWmwHeatmap(snapshot, 12)!;
    expect(map.months).toHaveLength(5);
    const flows = buildWmwFlows(snapshot, 12)!;
    expect(map.netTotal).toBeCloseTo(flows.netChange, 6);
    for (const row of map.rows) {
      expect(row.cells.reduce((a, b) => a + b, 0)).toBeCloseTo(row.total, 6);
    }
    expect(map.maxAbs).toBeGreaterThan(0);
  });

  it('series cover each holding and the total', () => {
    const { holdings, total } = buildWmwHoldingSeries(snapshot, 36);
    expect(holdings.map((h) => h.id).sort()).toEqual(['BROKER', 'CAR', 'CASH', 'COIN', 'HOME']);
    const sum = holdings.reduce((s, h) => s + h.latest, 0);
    expect(total!.latest).toBeCloseTo(sum, 6);
    expect(total!.change12m).toBeNull(); // only six months of history
  });
});
