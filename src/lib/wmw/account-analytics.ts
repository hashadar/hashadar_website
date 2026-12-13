/**
 * Account analytics for the investment and cash Account pages. Derived from the
 * Snapshot only: contributions against growth, drawdown, monthly market gain,
 * contribution sources, price per unit, cash movement and cash share.
 */

import { computeNetWorth } from '@/lib/wmw/net-worth';
import type { CalendarMonth, WmwSnapshot } from '@/lib/wmw/types';

const TAX_RELIEF = /tax relief/i;

export type WmwInvestmentAnalytics = {
  accountId: string;
  months: CalendarMonth[];
  value: number[];
  /** First balance plus net Cashflows to date: money paid in. */
  contributed: number[];
  /** Value minus contributed. */
  growth: number[];
  /** Net Cashflow in each month (into the account positive). */
  flow: number[];
  /** Value change in the month not explained by Cashflows. */
  market: number[];
  /** Cashflow-adjusted return index, 1 at the first month. */
  index: number[];
  /** Index ÷ running peak − 1, always ≤ 0. */
  drawdown: number[];
  worstDrawdown: number;
  worstMonth: CalendarMonth | null;
  /** Share of the worst fall that has been regained, 0..1; null without a fall. */
  recoveredShare: number | null;
  currentDrawdown: number;
  /** Growth ÷ contributed; null when nothing was contributed. */
  growthOnContributed: number | null;
  sources: { personal: number; taxRelief: number; withdrawn: number };
  /** Latest first. */
  recentContributions: Array<{
    date: string;
    amount: number;
    description: string;
    taxRelief: boolean;
  }>;
  /** Implied price per unit (balance ÷ units); empty without units. */
  unitPrice: Array<{ month: CalendarMonth; price: number; units: number }>;
};

/** Last Balance per calendar month for one Account, in order. */
function monthlyBalances(snapshot: WmwSnapshot, accountId: string) {
  const byMonth = new Map<
    string,
    { date: string; balance: number; units: number | null }
  >();
  for (const row of snapshot.balances) {
    if (row.accountId !== accountId) continue;
    const key = row.date.slice(0, 7);
    const seen = byMonth.get(key);
    if (!seen || row.date >= seen.date) {
      byMonth.set(key, {
        date: row.date,
        balance: row.balance,
        units: row.units,
      });
    }
  }
  return [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function buildInvestmentAnalytics(
  snapshot: WmwSnapshot,
  accountId: string,
): WmwInvestmentAnalytics | null {
  const rows = monthlyBalances(snapshot, accountId);
  if (rows.length === 0) return null;
  const cashflows = snapshot.cashflows
    .filter((cf) => cf.accountId === accountId)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const months = rows.map(([m]) => m);
  const value = rows.map(([, r]) => r.balance);
  const flowByMonth = new Map<string, number>();
  for (const cf of cashflows) {
    const key = cf.date.slice(0, 7);
    flowByMonth.set(key, (flowByMonth.get(key) ?? 0) + cf.amount);
  }
  // Cashflows before the first Balance are already inside it.
  const flow = months.map((m, i) => (i === 0 ? 0 : (flowByMonth.get(m) ?? 0)));
  const contributed: number[] = [];
  flow.forEach((f, i) =>
    contributed.push(i === 0 ? value[0]! : contributed[i - 1]! + f),
  );
  const growth = value.map((v, i) => v - contributed[i]!);
  const market = value.map((v, i) =>
    i === 0 ? 0 : v - value[i - 1]! - flow[i]!,
  );

  const index: number[] = [1];
  for (let i = 1; i < months.length; i++) {
    const prev = value[i - 1]!;
    index.push(
      prev !== 0 ? index[i - 1]! * (1 + market[i]! / prev) : index[i - 1]!,
    );
  }
  let peak = 1;
  const drawdown = index.map((v) => {
    peak = Math.max(peak, v);
    return v / peak - 1;
  });
  const worstDrawdown = Math.min(0, ...drawdown);
  const worstIdx = worstDrawdown < 0 ? drawdown.indexOf(worstDrawdown) : -1;
  const currentDrawdown = drawdown[drawdown.length - 1]!;
  const recoveredShare =
    worstDrawdown < 0 ? 1 - currentDrawdown / worstDrawdown : null;

  let personal = 0;
  let taxRelief = 0;
  let withdrawn = 0;
  for (const cf of cashflows) {
    if (cf.transactionType === 'Contribution') {
      if (TAX_RELIEF.test(cf.description)) taxRelief += cf.amount;
      else personal += cf.amount;
    } else if (cf.transactionType === 'Withdrawal') {
      withdrawn += Math.abs(cf.amount);
    }
  }

  const recentContributions = cashflows
    .filter((cf) => cf.transactionType === 'Contribution')
    .slice(-6)
    .reverse()
    .map((cf) => ({
      date: cf.date,
      amount: cf.amount,
      description: cf.description,
      taxRelief: TAX_RELIEF.test(cf.description),
    }));

  const unitPrice = rows.flatMap(([month, r]) =>
    r.units !== null && r.units > 0
      ? [{ month, price: r.balance / r.units, units: r.units }]
      : [],
  );

  const lastContributed = contributed[contributed.length - 1]!;
  return {
    accountId,
    months,
    value,
    contributed,
    growth,
    flow,
    market,
    index,
    drawdown,
    worstDrawdown,
    worstMonth: worstIdx >= 0 ? months[worstIdx]! : null,
    recoveredShare,
    currentDrawdown,
    growthOnContributed:
      lastContributed > 0 ? growth[growth.length - 1]! / lastContributed : null,
    sources: { personal, taxRelief, withdrawn },
    recentContributions,
    unitPrice,
  };
}

export type WmwCashAnalytics = {
  accountId: string;
  months: CalendarMonth[];
  balance: number[];
  /** Month-on-month change; first entry is 0. */
  change: number[];
  /** Last 12 changes (or fewer). */
  recentChange: Array<{ month: CalendarMonth; value: number }>;
  averageChange: number | null;
  high12: { month: CalendarMonth; value: number };
  low12: { month: CalendarMonth; value: number };
  /** Other Accounts in the same Category, summed. */
  others: number[];
  otherNames: string[];
  /** This Account ÷ all Accounts in its Category. */
  shareOfCategory: number[];
  /** This Account ÷ Net Worth; null where Net Worth is not positive. */
  shareOfNetWorth: Array<number | null>;
  largestMoves: Array<{ month: CalendarMonth; value: number }>;
};

export function buildCashAnalytics(
  snapshot: WmwSnapshot,
  accountId: string,
): WmwCashAnalytics | null {
  const account = snapshot.accounts.find((a) => a.accountId === accountId);
  if (!account) return null;
  const rows = monthlyBalances(snapshot, accountId);
  if (rows.length === 0) return null;
  const months = rows.map(([m]) => m);
  const balance = rows.map(([, r]) => r.balance);
  const change = balance.map((v, i) => (i === 0 ? 0 : v - balance[i - 1]!));

  const recentChange = months
    .map((month, i) => ({ month, value: change[i]! }))
    .slice(1)
    .slice(-12);
  const averageChange = recentChange.length
    ? recentChange.reduce((s, c) => s + c.value, 0) / recentChange.length
    : null;

  const window = months
    .map((month, i) => ({ month, value: balance[i]! }))
    .slice(-12);
  const high12 = window.reduce((a, b) => (b.value > a.value ? b : a));
  const low12 = window.reduce((a, b) => (b.value < a.value ? b : a));

  const siblings = snapshot.accounts.filter(
    (a) => a.categoryId === account.categoryId && a.accountId !== accountId,
  );
  const siblingIds = new Set(siblings.map((a) => a.accountId));
  const netWorth = new Map(
    computeNetWorth(snapshot).months.map((m) => [m.month, m]),
  );
  const others = months.map((m) =>
    (netWorth.get(m)?.byAccount ?? [])
      .filter((row) => siblingIds.has(row.accountId))
      .reduce((s, row) => s + row.balance, 0),
  );
  const shareOfCategory = balance.map((v, i) => {
    const total = v + others[i]!;
    return total > 0 ? v / total : 0;
  });
  const shareOfNetWorth = months.map((m, i) => {
    const total = netWorth.get(m)?.total ?? 0;
    return total > 0 ? balance[i]! / total : null;
  });

  const largestMoves = months
    .map((month, i) => ({ month, value: change[i]! }))
    .slice(1)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 5)
    .filter((m) => m.value !== 0);

  return {
    accountId,
    months,
    balance,
    change,
    recentChange,
    averageChange,
    high12,
    low12,
    others,
    otherNames: siblings.map((a) => a.accountName),
    shareOfCategory,
    shareOfNetWorth,
    largestMoves,
  };
}
