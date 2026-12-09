/**
 * What moved Net Worth between two consecutive months, split into drivers.
 * Every account's change lands in exactly one driver, so the steps always sum
 * to the month's change.
 */

import { computeNetWorth, type NetWorthMonth } from '@/lib/wmw/net-worth';
import {
  WMW_INVESTABLE_CATEGORY_IDS,
  type CalendarMonth,
  type WmwSnapshot,
} from '@/lib/wmw/types';

export type WmwWaterfallDriver =
  'contributions' | 'market' | 'cash' | 'debt' | 'revaluation';

export const WMW_WATERFALL_ORDER: WmwWaterfallDriver[] = [
  'contributions',
  'market',
  'cash',
  'debt',
  'revaluation',
];

export type WmwWaterfall = {
  month: CalendarMonth;
  priorMonth: CalendarMonth;
  start: number;
  end: number;
  steps: Array<{ driver: WmwWaterfallDriver; value: number }>;
};

const TRADE_TYPES = ['Contribution', 'Withdrawal'];

/** One Account's change in one month, assigned to a driver. */
export type WmwDriverDelta = {
  accountId: string;
  driver: WmwWaterfallDriver;
  value: number;
};

/**
 * Month-on-month change of every Account, each assigned to one driver.
 * `index` is the position in `computeNetWorth(snapshot).months` (must be > 0).
 */
export function monthDriverDeltas(
  snapshot: WmwSnapshot,
  months: NetWorthMonth[],
  index: number,
): WmwDriverDelta[] {
  const current = months[index]!;
  const prior = months[index - 1]!;
  const categories = new Map(snapshot.categories.map((c) => [c.categoryId, c]));
  const accounts = new Map(snapshot.accounts.map((a) => [a.accountId, a]));
  const investable = new Set<string>(WMW_INVESTABLE_CATEGORY_IDS);

  const flows = new Map<string, number>();
  for (const flow of snapshot.cashflows) {
    if (!TRADE_TYPES.includes(flow.transactionType)) continue;
    if (flow.date.slice(0, 7) !== current.month) continue;
    flows.set(flow.accountId, (flows.get(flow.accountId) ?? 0) + flow.amount);
  }

  const priorBy = new Map(prior.byAccount.map((r) => [r.accountId, r.contribution]));
  const currentBy = new Map(current.byAccount.map((r) => [r.accountId, r.contribution]));
  const out: WmwDriverDelta[] = [];
  for (const id of new Set([...priorBy.keys(), ...currentBy.keys()])) {
    const delta = (currentBy.get(id) ?? 0) - (priorBy.get(id) ?? 0);
    const account = accounts.get(id);
    const category = account ? categories.get(account.categoryId) : undefined;
    if (!category) {
      out.push({ accountId: id, driver: 'revaluation', value: delta });
    } else if (category.sign < 0) {
      out.push({ accountId: id, driver: 'debt', value: delta });
    } else if (investable.has(category.categoryId)) {
      const contributed = flows.get(id) ?? 0;
      out.push({ accountId: id, driver: 'contributions', value: contributed });
      out.push({ accountId: id, driver: 'market', value: delta - contributed });
    } else if (category.categoryId === 'CAT_CASH') {
      out.push({ accountId: id, driver: 'cash', value: delta });
    } else {
      out.push({ accountId: id, driver: 'revaluation', value: delta });
    }
  }
  return out;
}

/** Null when the month is unknown or has no prior month to compare with. */
export function buildWmwWaterfall(
  snapshot: WmwSnapshot,
  month: CalendarMonth,
): WmwWaterfall | null {
  const months = computeNetWorth(snapshot).months;
  const index = months.findIndex((m) => m.month === month);
  if (index <= 0) return null;
  const current = months[index]!;
  const prior = months[index - 1]!;

  const totals = new Map<WmwWaterfallDriver, number>();
  for (const delta of monthDriverDeltas(snapshot, months, index)) {
    totals.set(delta.driver, (totals.get(delta.driver) ?? 0) + delta.value);
  }

  const steps = WMW_WATERFALL_ORDER.map((driver) => ({
    driver,
    value: totals.get(driver) ?? 0,
  })).filter((step) => Math.abs(step.value) >= 0.005);

  return {
    month,
    priorMonth: prior.month,
    start: prior.total,
    end: current.total,
    steps,
  };
}
