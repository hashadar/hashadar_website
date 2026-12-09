import { cleanup, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WmwAnalysis } from '@/components/sections/labs/wmw/wmw-analysis';
import { WmwAccountDetail } from '@/components/sections/labs/wmw/wmw-account-detail';
import { WmwNav } from '@/components/sections/labs/wmw/wmw-nav';
import { WmwOverview } from '@/components/sections/labs/wmw/wmw-overview';
import { WmwProvider } from '@/components/sections/labs/wmw/wmw-provider';
import { wmw } from '@/data';
import { createWmw } from '@/lib/wmw/facade';
import { buildSampleSnapshot } from '@/lib/wmw/fixtures/sample-snapshot';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import { createMemoryWmwSnapshotStore } from '@/lib/wmw/snapshot-store';
import { createFixtureWorkbookSource } from '@/lib/wmw/workbook-source';

vi.mock('next/navigation', () => ({
  usePathname: () => '/labs/wmw',
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(cleanup);

function client() {
  return createWmw({
    workbookSource: createFixtureWorkbookSource(createSampleWorkbookRaw()),
    snapshotStore: createMemoryWmwSnapshotStore(buildSampleSnapshot()),
  });
}

/** Structural WCAG checks (contrast needs a real browser and is covered by manual axe runs). */
async function violationsIn(container: HTMLElement) {
  const result = await axe.run(container, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'],
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
      'landmark-one-main': { enabled: false },
      'page-has-heading-one': { enabled: false },
    },
  });
  return result.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

describe('WMW accessibility', () => {
  it('Overview has no structural WCAG violations', async () => {
    const c = client();
    const { container } = render(
      <WmwProvider wmwClient={c}>
        <WmwNav />
        <WmwOverview />
      </WmwProvider>,
    );
    await screen.findByRole('table', { name: wmw.overview.holdingsHeading });
    expect(await violationsIn(container)).toEqual([]);
  });

  it('Account detail has no structural WCAG violations', async () => {
    const c = client();
    const { container } = render(
      <WmwProvider wmwClient={c}>
        <WmwAccountDetail accountId="CAR_PORSCHE" />
      </WmwProvider>,
    );
    await screen.findByRole('heading', { level: 2, name: 'Porsche Taycan 4S' });
    expect(await violationsIn(container)).toEqual([]);
  });

  it.each([
    ['IBKR_ISA', 'IBKR ISA'],
    ['CB_ETH', 'Coinbase ETH'],
    ['CASH_HSBC', 'HSBC Current'],
  ])('Account detail for %s has no structural WCAG violations', async (id, name) => {
    const c = client();
    const { container } = render(
      <WmwProvider wmwClient={c}>
        <WmwAccountDetail accountId={id} />
      </WmwProvider>,
    );
    await screen.findByRole('heading', { level: 2, name });
    expect(await violationsIn(container)).toEqual([]);
  });

  it('Analysis has no structural WCAG violations', async () => {
    const c = client();
    const { container } = render(
      <WmwProvider wmwClient={c}>
        <WmwAnalysis />
      </WmwProvider>,
    );
    await screen.findByRole('table', { name: wmw.analysis.heatmapAria });
    expect(await violationsIn(container)).toEqual([]);
  });
});
