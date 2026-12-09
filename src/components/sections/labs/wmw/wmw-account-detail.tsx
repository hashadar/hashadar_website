'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Button, Heading, Text } from '@/components/ui';
import {
  useWmwData,
  withWmwData,
} from '@/components/sections/labs/wmw/wmw-provider';
import { WmwDetailSkeleton } from '@/components/sections/labs/wmw/wmw-skeleton';
import { partitionAccountsByActivity } from '@/lib/wmw/account-activity';
import { momDeltaClassName } from '@/components/sections/labs/wmw/wmw-dense-table';
import {
  formatSignedGbp,
  formatSignedRate,
  WmwAccountDetailHeader,
  WmwAccountMetadata,
  WmwCashflowSummary,
} from '@/components/sections/labs/wmw/wmw-account-detail-parts';
import { WmwCashDetail } from '@/components/sections/labs/wmw/wmw-cash-detail';
import { WmwInvestmentDetail } from '@/components/sections/labs/wmw/wmw-investment-detail';
import { WmwPairDetail } from '@/components/sections/labs/wmw/wmw-pair-detail';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { wmw } from '@/data';
import type { WmwFacade } from '@/lib/wmw/facade';
import {
  formatGbp,
  formatIsoDate,
  formatMileage,
  formatQuantity,
} from '@/lib/wmw/format';
import { buildWmwAccountDetailView } from '@/lib/wmw/account-detail-view';
import {
  buildCashAnalytics,
  buildInvestmentAnalytics,
} from '@/lib/wmw/account-analytics';
import { buildPairAnalytics } from '@/lib/wmw/pair-analytics';
import { cn } from '@/lib/utils';

export type WmwAccountDetailProps = {
  accountId: string;
  /** Injectable facade for Vitest; defaults to Amplify-backed client. */
  wmwClient?: WmwFacade;
};

function WmwAccountDetailInner({ accountId }: { accountId: string }) {
  const copy = wmw.accountDetail;
  const { snapshot, status, retry } = useWmwData();

  const view = useMemo(
    () =>
      status === 'ready'
        ? buildWmwAccountDetailView(snapshot, accountId)
        : null,
    [status, snapshot, accountId],
  );
  const pairAnalytics = useMemo(() => {
    if (!snapshot || !view || view.status !== 'ready' || !view.pair) return null;
    return buildPairAnalytics(snapshot, view.pair.pairId);
  }, [snapshot, view]);
  const investmentAnalytics = useMemo(() => {
    if (!snapshot || !view || view.status !== 'ready') return null;
    if (view.pair || !view.investable) return null;
    return buildInvestmentAnalytics(snapshot, view.account.accountId);
  }, [snapshot, view]);
  const isCash =
    view?.status === 'ready' && !view.pair && view.account.categoryId === 'CAT_CASH';
  const cashAnalytics = useMemo(() => {
    if (!snapshot || !view || view.status !== 'ready' || !isCash) return null;
    return buildCashAnalytics(snapshot, view.account.accountId);
  }, [snapshot, view, isCash]);
  const neighbours = useMemo(() => {
    if (!snapshot) return { previous: null, next: null };
    const groups = partitionAccountsByActivity(snapshot);
    const ordered = [...groups.active, ...groups.inactive];
    const index = ordered.findIndex((a) => a.accountId === accountId);
    if (index === -1) return { previous: null, next: null };
    return {
      previous: ordered[index - 1] ?? null,
      next: ordered[index + 1] ?? null,
    };
  }, [snapshot, accountId]);

  if (status === 'loading') {
    return <WmwDetailSkeleton label={copy.loadingLabel} />;
  }

  if (status === 'error') {
    return (
      <div role="alert" className="max-w-md space-y-3">
        <Text variant="muted" className="!text-[var(--wmw-muted)]">{copy.errorLabel}</Text>
        <Button type="button" variant="outline" size="xs" onClick={retry}>
          {wmw.overview.retryLabel}
        </Button>
      </div>
    );
  }

  if (!view || view.status === 'not-found') {
    return (
      <div className="max-w-xl space-y-2">
        <Heading size="sm" as="h2">
          {copy.notFoundHeading}
        </Heading>
        <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
          {copy.notFoundDescription}
        </Text>
        <Link
          href="/labs/wmw"
          className="inline-flex font-body text-sm text-[var(--foreground)] underline underline-offset-4"
        >
          {copy.backToOverviewLabel}
        </Link>
      </div>
    );
  }

  if (view.pair) {
    return (
      <WmwPairDetail
        view={view}
        pair={view.pair}
        neighbours={neighbours}
        analytics={pairAnalytics}
      />
    );
  }

  if (view.investable) {
    return (
      <WmwInvestmentDetail
        view={view}
        analytics={investmentAnalytics}
        neighbours={neighbours}
      />
    );
  }

  if (isCash) {
    return (
      <WmwCashDetail view={view} analytics={cashAnalytics} neighbours={neighbours} />
    );
  }

  const momClass = momDeltaClassName(view.balanceMomDelta);

  return (
    <div className="space-y-4">
      <WmwAccountDetailHeader
        name={view.account.accountName}
        asOf={view.asOf}
        neighbours={neighbours}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4">
          <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-body text-[0.65rem] uppercase tracking-[0.08em] text-[var(--wmw-muted)]">
                {copy.latestBalanceLabel}
              </p>
              <p className="mt-0.5 font-mono text-2xl tabular-nums text-[var(--foreground)]">
                {view.latestBalance === null
                  ? '—'
                  : formatGbp(view.latestBalance, true)}
              </p>
              <p
                className={cn(
                  'mt-1 flex flex-wrap gap-x-3 font-mono text-sm tabular-nums',
                  momClass,
                )}
              >
                <span>
                  {view.balanceMomDelta === null
                    ? '—'
                    : formatSignedGbp(view.balanceMomDelta)}
                </span>
                <span>
                  {view.balanceMomPct === null
                    ? '—'
                    : formatSignedRate(view.balanceMomPct)}
                </span>
              </p>
            </div>

          </section>

          <section className="space-y-3">
            <Heading size="sm" as="h3">
              {copy.seriesViewBalanceLabel}
            </Heading>
            {view.balanceHistory.length === 0 ? (
              <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
                {copy.seriesEmptyLabel}
              </Text>
            ) : (
              <WmwSeriesChart
                size="compact"
                points={view.balanceHistory.map((point) => ({
                  label: formatIsoDate(point.date),
                  value: point.balance,
                }))}
                ariaLabel={copy.balanceChartAriaLabel}
                formatValue={(value) => formatGbp(value)}
                formatHoverValue={(value) => formatGbp(value, true)}
              />
            )}
          </section>

          {view.unitsHistory ? (
            <section className="space-y-2">
              <Heading size="sm" as="h3">
                {copy.unitsHeading}
              </Heading>
              <WmwSeriesChart
                size="compact"
                points={view.unitsHistory.map((point) => ({
                  label: formatIsoDate(point.date),
                  value: point.value,
                }))}
                ariaLabel={copy.unitsChartAriaLabel}
                formatValue={formatQuantity}
              />
            </section>
          ) : null}

          {view.mileageHistory ? (
            <section className="space-y-2">
              <Heading size="sm" as="h3">
                {copy.mileageHeading}
              </Heading>
              <WmwSeriesChart
                size="compact"
                points={view.mileageHistory.map((point) => ({
                  label: formatIsoDate(point.date),
                  value: point.value,
                }))}
                ariaLabel={copy.mileageChartAriaLabel}
                formatValue={formatMileage}
              />
            </section>
          ) : null}
        </div>

        <aside className="space-y-5 border-t border-[var(--border)] pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <section className="space-y-2">
            <Heading size="sm" as="h3">
              {copy.metadataHeading}
            </Heading>
            <WmwAccountMetadata
              account={view.account}
              category={view.category}
            />
          </section>

          <section className="space-y-2">
            <Heading size="sm" as="h3">
              {copy.cashflowsHeading}
            </Heading>
            <WmwCashflowSummary summary={view.cashflowSummary} />
          </section>
        </aside>
      </div>
    </div>
  );
}

export const WmwAccountDetail = withWmwData<WmwAccountDetailProps>(
  ({ accountId }: { accountId: string }) => (
    <WmwAccountDetailInner accountId={accountId} />
  ),
);
