import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WmwAccountDetail } from '@/components/sections/labs/wmw/wmw-account-detail';
import { wmw } from '@/data';
import { createWmw } from '@/lib/wmw/facade';
import { buildChartsSnapshot } from '@/lib/wmw/charts-lib.test-helpers';
import { buildSampleSnapshot } from '@/lib/wmw/fixtures/sample-snapshot';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import { createMemoryWmwSnapshotStore } from '@/lib/wmw/snapshot-store';
import { createFixtureWorkbookSource } from '@/lib/wmw/workbook-source';

afterEach(() => {
  cleanup();
});

function createClient(
  initialSnapshot: ReturnType<
    typeof buildSampleSnapshot
  > | null = buildSampleSnapshot({
    cashflows: [
      {
        date: '2026-01-20',
        accountId: 'IBKR_ISA',
        amount: 20_000,
        transactionType: 'Contribution',
        description: 'Open',
      },
    ],
  }),
) {
  return createWmw({
    workbookSource: createFixtureWorkbookSource(createSampleWorkbookRaw()),
    snapshotStore: createMemoryWmwSnapshotStore(initialSnapshot),
    now: () => new Date('2026-03-31T18:00:00.000Z'),
  });
}

describe('WmwAccountDetail', () => {
  it('shows not-found for an unknown Account ID', async () => {
    const client = createClient();
    render(<WmwAccountDetail accountId="DOES_NOT_EXIST" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', {
        name: wmw.accountDetail.notFoundHeading,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: wmw.accountDetail.backToOverviewLabel,
      }),
    ).toHaveAttribute('href', '/labs/wmw');
  });

  it('shows property panels for a house and mortgage pair', async () => {
    render(
      <WmwAccountDetail
        accountId="HOME"
        wmwClient={createClient(buildChartsSnapshot())}
      />,
    );
    await screen.findByRole('heading', { level: 2, name: 'HOME' });
    for (const heading of [
      wmw.charts.pair.bandHeading,
      wmw.charts.pair.ltvHeading,
      wmw.charts.pair.attributionHeading,
      wmw.charts.pair.milestonesHeading,
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    }
    expect(screen.queryByText(wmw.charts.pair.mileageHeading)).toBeNull();
    expect(
      screen.getByText('Loan to value fell below 80.0%'),
    ).toBeInTheDocument();
  });

  it('renders one combined page for the paired car and loan', async () => {
    const client = createClient(
      buildSampleSnapshot({
        cashflows: [
          {
            date: '2026-02-28',
            accountId: 'LOAN_MOTONOVO',
            amount: 2_000,
            transactionType: 'Loan Repayment',
            description: 'Monthly',
          },
        ],
      }),
    );
    render(<WmwAccountDetail accountId="CAR_PORSCHE" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Porsche Taycan 4S',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(wmw.accountDetail.pairEquityLabel),
    ).toBeInTheDocument();
    expect(screen.getAllByText('£30,000.00').length).toBeGreaterThan(0);
    expect(
      screen.getByText('Asset £77,000 less liability £47,000'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: wmw.charts.pair.bandAriaLabel,
      }),
    ).toBeInTheDocument();
    // Vehicle panels: depreciation curve, value against mileage, loan paydown.
    for (const heading of [
      wmw.charts.pair.retainedHeading,
      wmw.charts.pair.mileageHeading,
      wmw.charts.pair.paydownHeading,
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    }

    // Car value, Mileage, and loan Balance history
    expect(
      screen.getByRole('img', {
        name: `${wmw.accountDetail.balanceChartAriaLabel}: Porsche Taycan 4S`,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: `${wmw.accountDetail.balanceChartAriaLabel}: Motonovo Finance`,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: `${wmw.accountDetail.mileageChartAriaLabel}: Porsche Taycan 4S`,
      }),
    ).toBeInTheDocument();

    // Both Accounts' metadata and the loan's Loan Repayment Cashflows
    expect(screen.getByText('Private')).toBeInTheDocument();
    expect(screen.getByText('Cars')).toBeInTheDocument();
    expect(screen.getByText('Loans')).toBeInTheDocument();
    expect(
      screen.getByText(wmw.accountDetail.cashflowsRepaymentsLabel),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(wmw.accountDetail.mwrHeading),
    ).not.toBeInTheDocument();
  });

  it('resolves the loan Account ID to the same combined page', async () => {
    const client = createClient();
    render(<WmwAccountDetail accountId="LOAN_MOTONOVO" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Porsche Taycan 4S',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: wmw.accountDetail.notFoundHeading,
      }),
    ).not.toBeInTheDocument();
  });

  it('shows the cash page for a cash Account', async () => {
    const client = createClient();
    render(<WmwAccountDetail accountId="CASH_HSBC" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', { name: 'HSBC Current' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.charts.cash.balanceHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: wmw.charts.cash.balanceAriaLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.charts.cash.changeHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.charts.cash.shareHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.accountDetail.metadataHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(wmw.accountDetail.cashflowsEmptyLabel),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('tab', {
        name: wmw.accountDetail.seriesViewPerformanceLabel,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(wmw.accountDetail.mwrHeading),
    ).not.toBeInTheDocument();
  });

  it('shows contributions, drawdown and return for an investment Account', async () => {
    const client = createClient();
    render(<WmwAccountDetail accountId="IBKR_ISA" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', { name: 'IBKR ISA' }),
    ).toBeInTheDocument();
    const copy = wmw.charts.invest;
    for (const heading of [
      copy.growthHeading,
      copy.drawdownHeading,
      copy.paidHeading,
      copy.returnHeading,
      copy.sourcesHeading,
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('img', { name: copy.growthAriaLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: copy.drawdownAriaLabel }),
    ).toBeInTheDocument();
    const returns = screen.getByRole('list', { name: copy.returnAriaLabel });
    for (const label of [
      wmw.overview.periodYtd,
      wmw.overview.period3m,
      wmw.overview.period1y,
      wmw.overview.periodMax,
    ]) {
      expect(returns).toHaveTextContent(label);
    }
    expect(
      screen.queryByRole('heading', { name: copy.unitPriceHeading }),
    ).not.toBeInTheDocument();
  });

  it('adds price per unit for an Account that records units', async () => {
    const client = createClient(
      buildSampleSnapshot({
        cashflows: [
          {
            date: '2026-01-05',
            accountId: 'CB_ETH',
            amount: 2_000,
            transactionType: 'Contribution',
            description: 'Buy ETH',
          },
        ],
      }),
    );
    render(<WmwAccountDetail accountId="CB_ETH" wmwClient={client} />);

    expect(
      await screen.findByRole('heading', { name: 'Coinbase ETH' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.charts.invest.unitPriceHeading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: wmw.charts.invest.unitPriceAriaLabel }),
    ).toBeInTheDocument();
    expect(screen.getByText('Buy ETH')).toBeInTheDocument();
    expect(
      screen.getByText(wmw.accountDetail.cashflowsCountLabel),
    ).toBeInTheDocument();
  });
});
