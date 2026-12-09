import type { WmwSnapshot } from '@/lib/wmw/types';

/** Small synthetic Snapshot: cash, brokerage, crypto, a financed car pair, a house pair. */
export function buildChartsSnapshot(): WmwSnapshot {
  const categories: WmwSnapshot['categories'] = [
    { categoryId: 'CAT_CASH', type: 'Asset', class: 'Cash', sign: 1 },
    { categoryId: 'CAT_BROKERAGE', type: 'Asset', class: 'Investments', sign: 1 },
    { categoryId: 'CAT_CRYPTO', type: 'Asset', class: 'Investments', sign: 1 },
    { categoryId: 'CAT_VEHICLE', type: 'Asset', class: 'Vehicles', sign: 1 },
    { categoryId: 'CAT_LOAN', type: 'Liability', class: 'Loans', sign: -1 },
    { categoryId: 'CAT_PROPERTY', type: 'Asset', class: 'Property', sign: 1 },
    { categoryId: 'CAT_MORTGAGE', type: 'Liability', class: 'Mortgage', sign: -1 },
  ];
  const account = (
    accountId: string,
    categoryId: string,
    pairId: string | null = null,
  ) => ({
    accountId,
    accountName: accountId,
    platform: 'x',
    categoryId,
    currency: 'GBP',
    pairId,
  });
  const accounts = [
    account('CASH', 'CAT_CASH'),
    account('BROKER', 'CAT_BROKERAGE'),
    account('COIN', 'CAT_CRYPTO'),
    account('CAR', 'CAT_VEHICLE', 'PAIR_CAR'),
    account('CAR_LOAN', 'CAT_LOAN', 'PAIR_CAR'),
    account('HOME', 'CAT_PROPERTY', 'PAIR_HOME'),
    account('MORT', 'CAT_MORTGAGE', 'PAIR_HOME'),
  ];
  // Six months: Jan..Jun 2026.
  const rows: Record<string, number[]> = {
    CASH: [1000, 1100, 1200, 1300, 1400, 1500],
    BROKER: [10000, 10500, 11800, 11000, 12000, 13000],
    COIN: [500, 600, 400, 700, 800, 900],
    CAR: [50000, 49000, 48000, 47000, 46000, 45000],
    CAR_LOAN: [40000, 39000, 38000, 37000, 36000, 35000],
    HOME: [300000, 300000, 305000, 305000, 310000, 310000],
    MORT: [250000, 249000, 248000, 247000, 246000, 245000],
  };
  const balances: WmwSnapshot['balances'] = [];
  for (const [accountId, series] of Object.entries(rows)) {
    series.forEach((balance, i) => {
      balances.push({
        date: `2026-0${i + 1}-28`,
        accountId,
        balance,
        units: null,
        mileage: accountId === 'CAR' ? 10000 + i * 1000 : null,
      });
    });
  }
  const cashflows: WmwSnapshot['cashflows'] = [
    { date: '2026-03-10', accountId: 'BROKER', amount: 500, transactionType: 'Contribution', description: '' },
    { date: '2026-03-12', accountId: 'BROKER', amount: -100, transactionType: 'Withdrawal', description: '' },
    { date: '2026-02-10', accountId: 'BROKER', amount: 999, transactionType: 'Contribution', description: '' },
  ];
  return { asOf: '2026-07-01T00:00:00Z', accounts, categories, balances, cashflows, warnings: [] };
}
