import { describe, expect, it } from 'vitest';
import {
  buildCashAnalytics,
  buildInvestmentAnalytics,
} from '@/lib/wmw/account-analytics';
import { buildChartsSnapshot } from '@/lib/wmw/charts-lib.test-helpers';
import type { WmwSnapshot } from '@/lib/wmw/types';

function investSnapshot(): WmwSnapshot {
  const base = buildChartsSnapshot();
  const balance = (
    date: string,
    accountId: string,
    amount: number,
    units: number | null = null,
  ) => ({
    date,
    accountId,
    balance: amount,
    units,
    mileage: null,
  });
  return {
    ...base,
    balances: [
      balance('2026-01-28', 'BROKER', 1000, 10),
      balance('2026-02-28', 'BROKER', 1600, 10), // +500 paid in, +100 market
      balance('2026-03-28', 'BROKER', 1350, 10), // fall of 250
      balance('2026-04-28', 'BROKER', 1700, 10), // recovery
    ],
    cashflows: [
      {
        date: '2026-02-10',
        accountId: 'BROKER',
        amount: 400,
        transactionType: 'Contribution',
        description: 'Personal',
      },
      {
        date: '2026-02-12',
        accountId: 'BROKER',
        amount: 100,
        transactionType: 'Contribution',
        description: 'Tax relief',
      },
      {
        date: '2026-04-02',
        accountId: 'BROKER',
        amount: -50,
        transactionType: 'Withdrawal',
        description: '',
      },
    ],
  };
}

describe('buildInvestmentAnalytics', () => {
  it('returns null for an Account with no Balances', () => {
    expect(buildInvestmentAnalytics(investSnapshot(), 'NOPE')).toBeNull();
  });

  it('separates contributed capital from growth and market movement', () => {
    const a = buildInvestmentAnalytics(investSnapshot(), 'BROKER')!;
    expect(a.months).toEqual(['2026-01', '2026-02', '2026-03', '2026-04']);
    expect(a.contributed).toEqual([1000, 1500, 1500, 1450]);
    expect(a.growth).toEqual([0, 100, -150, 250]);
    expect(a.flow).toEqual([0, 500, 0, -50]);
    expect(a.market).toEqual([0, 100, -250, 400]);
    expect(a.growthOnContributed).toBeCloseTo(250 / 1450);
  });

  it('measures drawdown from the cashflow-adjusted peak', () => {
    const a = buildInvestmentAnalytics(investSnapshot(), 'BROKER')!;
    expect(a.drawdown[0]).toBe(0);
    expect(a.drawdown[2]).toBeCloseTo(-250 / 1600 + 0, 5);
    expect(a.worstMonth).toBe('2026-03');
    expect(a.worstDrawdown).toBeCloseTo(a.drawdown[2]!);
    expect(a.currentDrawdown).toBe(0);
    expect(a.recoveredShare).toBe(1);
    expect(Math.max(...a.drawdown)).toBe(0);
  });

  it('reports no fall for a steadily rising Account', () => {
    const snap = investSnapshot();
    snap.balances = snap.balances.map((b, i) => ({
      ...b,
      balance: 1000 + i * 100,
    }));
    snap.cashflows = [];
    const a = buildInvestmentAnalytics(snap, 'BROKER')!;
    expect(a.worstMonth).toBeNull();
    expect(a.recoveredShare).toBeNull();
    expect(a.worstDrawdown).toBe(0);
  });

  it('splits contribution sources and tracks price per unit', () => {
    const a = buildInvestmentAnalytics(investSnapshot(), 'BROKER')!;
    expect(a.sources).toEqual({ personal: 400, taxRelief: 100, withdrawn: 50 });
    expect(a.recentContributions.map((c) => c.taxRelief)).toEqual([
      true,
      false,
    ]);
    expect(a.unitPrice.map((u) => u.price)).toEqual([100, 160, 135, 170]);
  });
});

describe('buildCashAnalytics', () => {
  it('describes balance, movement and share for a cash Account', () => {
    const snap = buildChartsSnapshot();
    const a = buildCashAnalytics(snap, 'CASH')!;
    expect(a.balance).toEqual([1000, 1100, 1200, 1300, 1400, 1500]);
    expect(a.change).toEqual([0, 100, 100, 100, 100, 100]);
    expect(a.averageChange).toBe(100);
    expect(a.high12).toEqual({ month: '2026-06', value: 1500 });
    expect(a.low12).toEqual({ month: '2026-01', value: 1000 });
    expect(a.otherNames).toEqual([]);
    expect(a.shareOfCategory.every((s) => s === 1)).toBe(true);
    const nw = a.shareOfNetWorth[5]!;
    expect(nw).toBeGreaterThan(0);
    expect(nw).toBeLessThan(1);
  });

  it('compares with other Accounts in the same Category', () => {
    const snap = buildChartsSnapshot();
    snap.accounts.push({
      accountId: 'CASH2',
      accountName: 'Wise',
      platform: 'x',
      categoryId: 'CAT_CASH',
      currency: 'GBP',
      pairId: null,
    });
    for (let i = 1; i <= 6; i++) {
      snap.balances.push({
        date: `2026-0${i}-28`,
        accountId: 'CASH2',
        balance: 1000,
        units: null,
        mileage: null,
      });
    }
    const a = buildCashAnalytics(snap, 'CASH')!;
    expect(a.otherNames).toEqual(['Wise']);
    expect(a.others).toEqual([1000, 1000, 1000, 1000, 1000, 1000]);
    expect(a.shareOfCategory[5]).toBeCloseTo(1500 / 2500);
  });

  it('orders the largest moves by size and returns null for unknown Accounts', () => {
    const snap = buildChartsSnapshot();
    snap.balances = snap.balances.map((b) =>
      b.accountId === 'CASH' && b.date === '2026-04-28'
        ? { ...b, balance: 5000 }
        : b,
    );
    const a = buildCashAnalytics(snap, 'CASH')!;
    expect(a.largestMoves[0]).toEqual({ month: '2026-04', value: 3800 });
    expect(a.largestMoves[1]!.value).toBe(-3600);
    expect(buildCashAnalytics(snap, 'NOPE')).toBeNull();
  });
});
