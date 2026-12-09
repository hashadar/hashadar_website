/**
 * Pair analytics: value, debt, equity, LTV, depreciation, paydown and
 * milestones for a Paired Account position. Derived from the Snapshot only.
 */

import { computeNetWorth } from '@/lib/wmw/net-worth';
import { buildPairGroups } from '@/lib/wmw/positions';
import type { CalendarMonth, WmwSnapshot } from '@/lib/wmw/types';

export type WmwPairKind = 'vehicle' | 'property' | 'other';

export type WmwPairMilestone = {
  month: CalendarMonth;
  kind: 'equity' | 'ltv';
  threshold: number;
};

export type WmwPairAnalytics = {
  pairId: string;
  kind: WmwPairKind;
  months: CalendarMonth[];
  value: number[];
  debt: number[];
  equity: number[];
  /** Debt ÷ value; null when value is zero. */
  ltv: Array<number | null>;
  /** Latest odometer reading in each month, or null. */
  mileage: Array<number | null>;
  /** Value as a share of the first value in the history (1 = purchase price). */
  retained: number[];
  milesDriven: number | null;
  /** £ of value lost per mile driven; null without positive mileage and loss. */
  depreciationPerMile: number | null;
  /** Average £ of value lost per month since the first month. */
  valueLostPerMonth: number | null;
  /** Monthly debt reduction (positive = paid down), most recent last. */
  paydown: Array<{ month: CalendarMonth; value: number }>;
  paydownAveragePerMonth: number | null;
  /** Share of the opening debt now repaid; null without opening debt. */
  repaidShare: number | null;
  monthsToClear: number | null;
  /** Equity growth per quarter-end, split into paydown and price change. */
  attribution: Array<{ month: CalendarMonth; paydown: number; price: number }>;
  milestones: WmwPairMilestone[];
};

export const WMW_EQUITY_MILESTONES = [
  10_000, 25_000, 50_000, 100_000, 250_000, 500_000,
];
export const WMW_LTV_MILESTONES = [0.9, 0.85, 0.8, 0.75, 0.7, 0.6, 0.5];

/** Quarter-end months (Mar, Jun, Sep, Dec) present in the series. */
function isQuarterEnd(month: CalendarMonth): boolean {
  return ['03', '06', '09', '12'].includes(month.slice(5, 7));
}

export function buildPairAnalytics(
  snapshot: WmwSnapshot,
  pairId: string,
): WmwPairAnalytics | null {
  const group = buildPairGroups(snapshot).get(pairId);
  if (!group || group.primary.role !== 'asset') return null;
  const assetId = group.primary.account.accountId;
  const debtIds = new Set(
    group.members
      .filter((m) => m !== group.primary)
      .map((m) => m.account.accountId),
  );

  const months: CalendarMonth[] = [];
  const value: number[] = [];
  const debt: number[] = [];
  for (const month of computeNetWorth(snapshot).months) {
    const asset = month.byAccount.find((row) => row.accountId === assetId);
    if (!asset) continue;
    months.push(month.month);
    value.push(asset.balance);
    debt.push(
      month.byAccount
        .filter((row) => debtIds.has(row.accountId))
        .reduce((sum, row) => sum + row.balance, 0),
    );
  }
  if (months.length === 0) return null;

  const mileageByMonth = new Map<string, { date: string; mileage: number }>();
  for (const balance of snapshot.balances) {
    if (balance.accountId !== assetId || balance.mileage === null) continue;
    const key = balance.date.slice(0, 7);
    const seen = mileageByMonth.get(key);
    if (!seen || balance.date > seen.date) {
      mileageByMonth.set(key, { date: balance.date, mileage: balance.mileage });
    }
  }
  const mileage = months.map((m) => mileageByMonth.get(m)?.mileage ?? null);
  const kind: WmwPairKind =
    group.primary.account.categoryId === 'CAT_PROPERTY'
      ? 'property'
      : mileage.some((m) => m !== null)
        ? 'vehicle'
        : 'other';

  const equity = value.map((v, i) => v - debt[i]!);
  const ltv = value.map((v, i) => (v > 0 ? debt[i]! / v : null));
  const first = value[0]!;
  const last = value.length - 1;
  const retained = value.map((v) => (first > 0 ? v / first : 0));

  const driven = mileage.filter((m): m is number => m !== null);
  const milesDriven =
    driven.length >= 2 ? driven[driven.length - 1]! - driven[0]! : null;
  const lost = first - value[last]!;
  const depreciationPerMile =
    milesDriven !== null && milesDriven > 0 && lost > 0
      ? lost / milesDriven
      : null;
  const valueLostPerMonth = last > 0 && lost > 0 ? lost / last : null;

  const paydownAll = months.slice(1).map((month, i) => ({
    month,
    value: debt[i]! - debt[i + 1]!,
  }));
  const paydown = paydownAll.slice(-12);
  const recent = paydown.filter((p) => p.value > 0);
  const paydownAveragePerMonth = recent.length
    ? recent.reduce((s, p) => s + p.value, 0) / recent.length
    : null;
  const openingDebt = debt[0]!;
  const repaidShare = openingDebt > 0 ? 1 - debt[last]! / openingDebt : null;
  const monthsToClear =
    paydownAveragePerMonth && debt[last]! > 0
      ? Math.ceil(debt[last]! / paydownAveragePerMonth)
      : null;

  const quarterIdx = months
    .map((m, i) => (isQuarterEnd(m) ? i : -1))
    .filter((i) => i >= 0);
  const attribution = quarterIdx
    .slice(1)
    .map((idx, k) => {
      const prev = quarterIdx[k]!;
      return {
        month: months[idx]!,
        paydown: debt[prev]! - debt[idx]!,
        price: value[idx]! - value[prev]!,
      };
    })
    .slice(-12);

  const milestones: WmwPairMilestone[] = [];
  for (const threshold of WMW_EQUITY_MILESTONES) {
    const at = equity.findIndex((e) => e >= threshold);
    if (at > 0)
      milestones.push({ month: months[at]!, kind: 'equity', threshold });
  }
  for (const threshold of WMW_LTV_MILESTONES) {
    const at = ltv.findIndex((l) => l !== null && l <= threshold);
    if (at > 0 && ltv[0] !== null && ltv[0] > threshold) {
      milestones.push({ month: months[at]!, kind: 'ltv', threshold });
    }
  }
  milestones.sort((a, b) => a.month.localeCompare(b.month));

  return {
    pairId,
    kind,
    months,
    value,
    debt,
    equity,
    ltv,
    mileage,
    retained,
    milesDriven,
    depreciationPerMile,
    valueLostPerMonth,
    paydown,
    paydownAveragePerMonth,
    repaidShare,
    monthsToClear,
    attribution,
    milestones,
  };
}
