import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { WmwAnalysis } from '@/components/sections/labs/wmw/wmw-analysis';
import { wmw } from '@/data';
import { createWmw } from '@/lib/wmw/facade';
import { buildChartsSnapshot } from '@/lib/wmw/charts-lib.test-helpers';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import { createMemoryWmwSnapshotStore } from '@/lib/wmw/snapshot-store';
import { createFixtureWorkbookSource } from '@/lib/wmw/workbook-source';

afterEach(cleanup);

function client(snapshot: ReturnType<typeof buildChartsSnapshot> | null) {
  return createWmw({
    workbookSource: createFixtureWorkbookSource(createSampleWorkbookRaw()),
    snapshotStore: createMemoryWmwSnapshotStore(snapshot),
    now: () => new Date('2026-07-01T00:00:00.000Z'),
  });
}

describe('WmwAnalysis', () => {
  it('shows flows, the monthly change grid and a sparkline per holding', async () => {
    render(<WmwAnalysis wmwClient={client(buildChartsSnapshot())} />);

    expect(
      await screen.findByRole('heading', { name: /Where the last 12 months came from/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /Flow of drivers/ }).length).toBeGreaterThan(0);

    const grid = screen.getByRole('table', { name: wmw.analysis.heatmapAria });
    expect(within(grid).getByRole('link', { name: 'HOME' })).toHaveAttribute(
      'href',
      '/labs/wmw/accounts/HOME',
    );
    expect(within(grid).getByText(wmw.analysis.heatmapNet)).toBeInTheDocument();

    expect(screen.getByText(wmw.analysis.totalName)).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /£/ }).length).toBeGreaterThanOrEqual(5);
  });

  it('shows an empty state without a Snapshot', async () => {
    render(<WmwAnalysis wmwClient={client(null)} />);
    expect(await screen.findByText(wmw.analysis.empty)).toBeInTheDocument();
  });
});
