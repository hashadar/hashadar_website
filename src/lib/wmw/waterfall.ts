/**
 * What moved Net Worth between two consecutive months, split into drivers.
 * Every account's change lands in exactly one driver, so the steps always sum
 * to the month's change.
 */

import { computeNetWorth } from '@/lib/wmw/net-worth';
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

  const categories = new Map(snapshot.categories.map((c) => [c.categoryId, c]));
  const accounts = new Map(snapshot.accounts.map((a) => [a.accountId, a]));
  const investable = new Set<string>(WMW_INVESTABLE_CATEGORY_IDS);

  const flows = new Map<string, number>();
  for (const flow of snapshot.cashflows) {
    if (!TRADE_TYPES.includes(flow.transactionType)) continue;
    if (flow.date.slice(0, 7) !== month) continue;
    flows.set(flow.accountId, (flows.get(flow.accountId) ?? 0) + flow.amount);
  }

  const priorBy = new Map(
    prior.byAccount.map((r) => [r.accountId, r.contribution]),
  );
  const currentBy = new Map(
    current.byAccount.map((r) => [r.accountId, r.contribution]),
  );
  const ids = new Set([...priorBy.keys(), ...currentBy.keys()]);
  const totals = new Map<WmwWaterfallDriver, number>();
  const add = (driver: WmwWaterfallDriver, value: number) =>
    totals.set(driver, (totals.get(driver) ?? 0) + value);

  for (const id of ids) {
    const delta = (currentBy.get(id) ?? 0) - (priorBy.get(id) ?? 0);
    const account = accounts.get(id);
    const category = account ? categories.get(account.categoryId) : undefined;
    if (!category) {
      add('revaluation', delta);
    } else if (category.sign < 0) {
      add('debt', delta);
    } else if (investable.has(category.categoryId)) {
      const contributed = flows.get(id) ?? 0;
      add('contributions', contributed);
      add('market', delta - contributed);
    } else if (category.categoryId === 'CAT_CASH') {
      add('cash', delta);
    } else {
      add('revaluation', delta);
    }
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
