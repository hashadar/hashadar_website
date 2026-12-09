import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WmwOverview } from '@/components/sections/labs/wmw/wmw-overview';
import { wmw } from '@/data';
import { createWmw } from '@/lib/wmw/facade';
import { buildSampleSnapshot } from '@/lib/wmw/fixtures/sample-snapshot';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import { createMemoryWmwSnapshotStore } from '@/lib/wmw/snapshot-store';
import {
  createFixtureWorkbookSource,
  type WmwWorkbookSource,
} from '@/lib/wmw/workbook-source';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

function createClient(options?: {
  initialSnapshot?: ReturnType<typeof buildSampleSnapshot> | null;
  workbookSource?: WmwWorkbookSource;
}) {
  return createWmw({
    workbookSource:
      options?.workbookSource ??
      createFixtureWorkbookSource(createSampleWorkbookRaw()),
    snapshotStore: createMemoryWmwSnapshotStore(
      options?.initialSnapshot === undefined
        ? buildSampleSnapshot({
            cashflows: [
              {
                date: '2026-01-20',
                accountId: 'IBKR_ISA',
                amount: 20_000,
                transactionType: 'Contribution',
                description: 'Open',
              },
            ],
          })
        : options.initialSnapshot,
    ),
    now: () => new Date('2026-03-31T18:00:00.000Z'),
  });
}

describe('WmwOverview', () => {
  it('shows empty Snapshot state when never refreshed', async () => {
    const client = createClient({ initialSnapshot: null });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('heading', { name: wmw.overview.heading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: wmw.overview.emptyHeading }),
    ).toBeInTheDocument();
    expect(screen.getByText(wmw.overview.emptyDescription)).toBeInTheDocument();
    expect(screen.getByText(wmw.overview.asOfUnknownLabel)).toBeInTheDocument();
  });

  it('renders hero Net Worth, KPIs and Account links from Snapshot', async () => {
    const client = createClient();
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('heading', {
        name: new RegExp(wmw.overview.historyHeading),
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('£53,000').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toHaveAttribute('href', '/labs/wmw/accounts/CAR_PORSCHE');
    expect(screen.queryByText('PAIR_TAYCAN')).not.toBeInTheDocument();
    expect(
      screen.getByLabelText(wmw.overview.monthSlicerLabel),
    ).toBeInTheDocument();
    // Net only: no Gross toggle any more.
    expect(
      screen.queryByRole('button', { name: wmw.overview.basisGrossLabel }),
    ).not.toBeInTheDocument();
  });

  it('shows one Taycan row at the net figure inside its Class group', async () => {
    const client = createClient();
    render(<WmwOverview wmwClient={client} />);

    const table = await screen.findByRole('table', {
      name: wmw.overview.holdingsHeading,
    });
    expect(
      within(table).getByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toHaveAttribute('href', '/labs/wmw/accounts/CAR_PORSCHE');
    expect(
      within(table).queryByText('Motonovo Finance'),
    ).not.toBeInTheDocument();
    expect(within(table).getAllByText('£30,000').length).toBeGreaterThan(0);
    expect(
      within(table).getByText('Asset £77,000 less liability £47,000'),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole('button', { name: /Collapse Cars/ }),
    ).toBeInTheDocument();
    expect(within(table).queryByText('Loans')).not.toBeInTheDocument();
  });

  it('collapses a Class group and sorts by name', async () => {
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);

    const table = await screen.findByRole('table', {
      name: wmw.overview.holdingsHeading,
    });
    await user.click(
      within(table).getByRole('button', { name: /Collapse Cars/ }),
    );
    expect(
      within(table).queryByRole('link', { name: 'Porsche Taycan 4S' }),
    ).not.toBeInTheDocument();
    expect(
      within(table).getByRole('button', { name: /Expand Cars/ }),
    ).toHaveAttribute('aria-expanded', 'false');

    await user.click(
      within(table).getByRole('button', { name: wmw.overview.columnAccount }),
    );
    expect(
      within(table).getByRole('columnheader', {
        name: new RegExp(wmw.overview.columnAccount),
      }),
    ).toHaveAttribute('aria-sort', 'ascending');
  });

  it('finds the single Taycan position when searching the loan name, without re-reading the Snapshot', async () => {
    const user = userEvent.setup();
    const client = createClient();
    const getSnapshot = vi.spyOn(client, 'getSnapshot');
    render(<WmwOverview wmwClient={client} />);

    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    const readsBefore = getSnapshot.mock.calls.length;
    await user.type(
      screen.getByLabelText(wmw.overview.accountSearchLabel),
      'motonovo',
    );

    const table = screen.getByRole('table', {
      name: wmw.overview.holdingsHeading,
    });
    expect(
      within(table).getByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();
    expect(
      within(table).queryByRole('link', { name: 'IBKR ISA' }),
    ).not.toBeInTheDocument();
    expect(getSnapshot.mock.calls.length).toBe(readsBefore);
  });

  it('shows no-match text when the search finds nothing', async () => {
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    await user.type(
      screen.getByLabelText(wmw.overview.accountSearchLabel),
      'zzzz',
    );
    expect(
      screen.getByText(wmw.overview.noSearchResultsLabel),
    ).toBeInTheDocument();
  });

  it('switches chart period and offers the chart data as a table', async () => {
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });

    const group = screen.getByRole('group', {
      name: wmw.overview.periodSelectorAriaLabel,
    });
    expect(
      within(group).getByRole('button', { name: wmw.overview.periodMax }),
    ).toHaveAttribute('aria-pressed', 'true');
    await user.click(
      within(group).getByRole('button', { name: wmw.overview.period1y }),
    );
    expect(
      within(group).getByRole('button', { name: wmw.overview.period1y }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getAllByText(wmw.overview.chartTableToggleLabel).length,
    ).toBeGreaterThan(0);
  });

  it('shows a Property KPI and net equity when a property pair is tracked', async () => {
    const base = buildSampleSnapshot();
    const snapshot = buildSampleSnapshot({
      categories: [
        ...base.categories,
        {
          categoryId: 'CAT_PROPERTY',
          type: 'Asset',
          class: 'Property',
          sign: 1,
        },
        {
          categoryId: 'CAT_MORTGAGE',
          type: 'Liability',
          class: 'Property',
          sign: -1,
        },
      ],
      accounts: [
        ...base.accounts,
        {
          accountId: 'HOME',
          accountName: '1 High Street',
          platform: 'None',
          categoryId: 'CAT_PROPERTY',
          currency: 'GBP',
          pairId: 'PAIR_HOME',
        },
        {
          accountId: 'MORT',
          accountName: 'Mortgage',
          platform: 'Bank',
          categoryId: 'CAT_MORTGAGE',
          currency: 'GBP',
          pairId: 'PAIR_HOME',
        },
      ],
      balances: [
        ...base.balances,
        {
          date: '2026-03-10',
          accountId: 'HOME',
          balance: 400_000,
          units: null,
          mileage: null,
        },
        {
          date: '2026-03-10',
          accountId: 'MORT',
          balance: 350_000,
          units: null,
          mileage: null,
        },
      ],
    });
    render(
      <WmwOverview wmwClient={createClient({ initialSnapshot: snapshot })} />,
    );

    expect(
      await screen.findByText(wmw.overview.kpiPropertyLabel),
    ).toBeInTheDocument();
    const table = screen.getByRole('table', {
      name: wmw.overview.holdingsHeading,
    });
    expect(
      within(table).getByRole('link', { name: '1 High Street' }),
    ).toBeInTheDocument();
    expect(
      within(table).getByText('Asset £400,000 less liability £350,000'),
    ).toBeInTheDocument();
  });

  describe('Refresh month selection', () => {
    const sheetsSerial = (year: number, month: number, day: number) =>
      (Date.UTC(year, month - 1, day) - Date.UTC(1899, 11, 30)) / 86_400_000;

    function workbookWithApril() {
      const raw = createSampleWorkbookRaw();
      raw.fact_Balances.push([
        sheetsSerial(2026, 4, 30),
        'ACC_ISA',
        11_000,
        '',
        '',
      ]);
      return createFixtureWorkbookSource(raw);
    }

    it('moves forward to a newly available month when viewing the latest', async () => {
      const user = userEvent.setup();
      render(
        <WmwOverview
          wmwClient={createClient({ workbookSource: workbookWithApril() })}
        />,
      );

      const slicer = await screen.findByLabelText(
        wmw.overview.monthSlicerLabel,
      );
      expect(slicer).toHaveValue('2026-03');

      await user.click(
        screen.getByRole('button', { name: wmw.overview.refreshLabel }),
      );

      await waitFor(() =>
        expect(
          screen.getByLabelText(wmw.overview.monthSlicerLabel),
        ).toHaveValue('2026-04'),
      );
    });

    it('keeps a month the user deliberately chose', async () => {
      const user = userEvent.setup();
      const base = buildSampleSnapshot();
      render(
        <WmwOverview
          wmwClient={createClient({
            workbookSource: workbookWithApril(),
            initialSnapshot: buildSampleSnapshot({
              balances: [
                ...base.balances,
                {
                  date: '2024-02-01',
                  accountId: 'IBKR_ISA',
                  balance: 10_500,
                  units: null,
                  mileage: null,
                },
              ],
            }),
          })}
        />,
      );

      const slicer = await screen.findByLabelText(
        wmw.overview.monthSlicerLabel,
      );
      await user.selectOptions(slicer, '2024-02');
      await user.click(
        screen.getByRole('button', { name: wmw.overview.refreshLabel }),
      );

      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: wmw.overview.refreshLabel }),
        ).toBeEnabled(),
      );
      expect(screen.getByLabelText(wmw.overview.monthSlicerLabel)).toHaveValue(
        '2024-02',
      );
    });
  });

  it('keeps last-good Snapshot and shows error when Refresh cannot reach Sheets', async () => {
    const failingSource: WmwWorkbookSource = {
      pullTabs: vi.fn(async () => {
        throw new Error('Sheets unreachable');
      }),
    };
    const client = createClient({ workbookSource: failingSource });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: wmw.overview.refreshLabel }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      wmw.overview.refreshErrorLastGoodLabel,
    );
    expect(
      screen.getByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('alert')).getByText(
        wmw.overview.refreshErrorLastGoodLabel,
      ),
    ).toBeInTheDocument();
  });

  it('shows empty-lab Refresh failure when no last-good Snapshot exists', async () => {
    const failingSource: WmwWorkbookSource = {
      pullTabs: vi.fn(async () => {
        throw new Error('WMW Workbook source is not configured');
      }),
    };
    const client = createClient({
      initialSnapshot: null,
      workbookSource: failingSource,
    });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('heading', { name: wmw.overview.emptyHeading }),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: wmw.overview.refreshLabel }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      wmw.overview.refreshErrorEmptyLabel,
    );
    expect(
      screen.getByRole('heading', { name: wmw.overview.emptyHeading }),
    ).toBeInTheDocument();
  });

  it('surfaces empty-tab Refresh failures distinctly from generic Sheets errors', async () => {
    const failingSource: WmwWorkbookSource = {
      pullTabs: vi.fn(async () => {
        throw new Error('Sheets pull missing values for tab dim_Accounts');
      }),
    };
    const client = createClient({ workbookSource: failingSource });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: wmw.overview.refreshLabel }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      wmw.overview.refreshErrorMissingTabLabel,
    );
    expect(
      screen.getByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();
  });

  it('surfaces Refresh warnings for unknown Transaction_Type to the Site Admin', async () => {
    const warningMessage =
      'Excluded Cashflow with unknown Transaction_Type "Dividend" from MWR inputs.';
    const client = createClient({
      initialSnapshot: buildSampleSnapshot({
        warnings: [
          {
            code: 'unknown_transaction_type',
            message: warningMessage,
            tab: 'fact_Cashflows',
            row: 2,
            details: {
              accountId: 'IBKR_ISA',
              date: '2026-02-01',
              transactionType: 'Dividend',
              amount: 100,
            },
          },
        ],
      }),
    });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByText(`${wmw.overview.warningsLabel} (1)`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(wmw.overview.warningsDescription),
    ).toBeInTheDocument();
    expect(screen.getByText(warningMessage)).toBeInTheDocument();
  });

  it('updates Refresh warnings after a successful Refresh from the Workbook', async () => {
    const raw = createSampleWorkbookRaw();
    raw.fact_Cashflows.push([
      46054,
      'IBKR_ISA',
      25,
      'Dividend',
      'Unknown type for warning surface',
    ]);
    const client = createClient({
      initialSnapshot: buildSampleSnapshot({ warnings: [] }),
      workbookSource: createFixtureWorkbookSource(raw),
    });
    render(<WmwOverview wmwClient={client} />);

    expect(
      await screen.findByRole('link', { name: 'Porsche Taycan 4S' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(new RegExp(wmw.overview.warningsLabel)),
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: wmw.overview.refreshLabel }),
    );

    expect(
      await screen.findByText(/Refresh warnings \(\d+\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/unknown Transaction_Type "Dividend"/i),
    ).toBeInTheDocument();
  });

  it('shows a skeleton while the Snapshot loads', () => {
    const client = createClient();
    render(<WmwOverview wmwClient={client} />);
    expect(
      screen.getByText(wmw.overview.loadingLabel, { selector: 'span' }),
    ).toBeInTheDocument();
  });

  it('offers retry when the Snapshot cannot be loaded', async () => {
    const user = userEvent.setup();
    const client = createClient();
    const getSnapshot = vi
      .spyOn(client, 'getSnapshot')
      .mockRejectedValueOnce(new Error('boom'));
    render(<WmwOverview wmwClient={client} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      wmw.overview.errorLabel,
    );
    await user.click(
      screen.getByRole('button', { name: wmw.overview.retryLabel }),
    );
    expect(
      await screen.findByRole('table', { name: wmw.overview.holdingsHeading }),
    ).toBeInTheDocument();
    expect(getSnapshot).toHaveBeenCalledTimes(2);
  });

  it('keeps the selected month in the URL and restores it', async () => {
    const user = userEvent.setup();
    const base = buildSampleSnapshot();
    const snapshot = buildSampleSnapshot({
      balances: [
        ...base.balances,
        {
          date: '2024-02-01',
          accountId: 'IBKR_ISA',
          balance: 10_500,
          units: null,
          mileage: null,
        },
      ],
    });
    const { unmount } = render(
      <WmwOverview wmwClient={createClient({ initialSnapshot: snapshot })} />,
    );
    const slicer = await screen.findByLabelText(wmw.overview.monthSlicerLabel);
    await user.selectOptions(slicer, '2024-02');
    expect(window.location.search).toContain('month=2024-02');
    unmount();

    render(
      <WmwOverview wmwClient={createClient({ initialSnapshot: snapshot })} />,
    );
    expect(
      await screen.findByLabelText(wmw.overview.monthSlicerLabel),
    ).toHaveValue('2024-02');
    window.history.replaceState(null, '', '/');
  });
  it('switches a holding out and recalculates every figure', async () => {
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    expect(screen.getAllByText('£53,000').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Include IBKR ISA' }));

    expect(
      screen.getByRole('button', { name: 'Include IBKR ISA' }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByText('£30,000').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('£53,000')).toHaveLength(0);
    expect(new URLSearchParams(window.location.search).get('hide')).toBe(
      'IBKR_ISA',
    );
  });

  it('restores hidden holdings from the URL and applies presets', async () => {
    window.history.replaceState(null, '', '/?hide=IBKR_ISA');
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    expect(
      screen.getByRole('button', { name: 'Include IBKR ISA' }),
    ).toHaveAttribute('aria-pressed', 'false');

    await user.click(
      screen.getByRole('button', { name: wmw.charts.filter.presets.all }),
    );
    expect(
      screen.getByRole('button', { name: 'Include IBKR ISA' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(new URLSearchParams(window.location.search).has('hide')).toBe(false);
  });

  it('keeps at least one holding in view', async () => {
    const user = userEvent.setup();
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    await user.click(
      screen.getByRole('button', { name: wmw.charts.filter.presets.liquid }),
    );
    const chips = screen
      .getAllByRole('button', { pressed: true })
      .filter((b) => b.getAttribute('aria-label')?.startsWith('Include '));
    expect(chips).toHaveLength(1);
    expect(chips[0]).toBeDisabled();
  });

  it('shows the waterfall, treemap and class chart', async () => {
    render(<WmwOverview wmwClient={createClient()} />);
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    expect(
      screen.getByRole('heading', { name: wmw.charts.waterfall.heading }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('list', { name: wmw.charts.treemap.ariaLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('img', { name: wmw.charts.classArea.ariaLabel })
        .length,
    ).toBeGreaterThan(0);
  });
});
