'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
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
import { WmwPairDetail } from '@/components/sections/labs/wmw/wmw-pair-detail';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { wmw } from '@/data';
import type { WmwFacade } from '@/lib/wmw/facade';
import type { MwrUnavailableReason } from '@/lib/wmw/mwr';
import {
  formatAnnualisedRate,
  formatGbp,
  formatIsoDate,
  formatMileage,
  formatQuantity,
} from '@/lib/wmw/format';
import { buildWmwAccountDetailView } from '@/lib/wmw/account-detail-view';
import { buildPairAnalytics } from '@/lib/wmw/pair-analytics';
import { cn } from '@/lib/utils';

export type WmwAccountDetailProps = {
  accountId: string;
  /** Injectable facade for Vitest; defaults to Amplify-backed client. */
  wmwClient?: WmwFacade;
};

type SeriesView = 'balance' | 'performance';

const SERIES_VIEWS: SeriesView[] = ['balance', 'performance'];

function WmwAccountDetailInner({ accountId }: { accountId: string }) {
  const copy = wmw.accountDetail;
  const { snapshot, status, retry } = useWmwData();
  const [seriesView, setSeriesView] = useState<SeriesView>('balance');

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

  const periodLabel = (value: 'YTD' | '1Y' | 'Max') => {
    if (value === 'YTD') return wmw.overview.periodYtd;
    if (value === '1Y') return wmw.overview.period1y;
    return wmw.overview.periodMax;
  };

  const mwrReasonLabel = (reason: MwrUnavailableReason) =>
    wmw.overview.mwrReasons[reason] ?? wmw.overview.mwrUnavailableLabel;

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

            {view.investable ? (
              <div className="sm:text-right">
                <p className="font-body text-[0.65rem] uppercase tracking-[0.08em] text-[var(--wmw-muted)]">
                  {copy.mwrHeading}
                </p>
                <p className="mt-1 font-mono text-sm tabular-nums text-[var(--foreground)]">
                  {view.mwr.map((row, index) => (
                    <span key={row.period}>
                      {index > 0 ? (
                        <span className="mx-1.5 text-[var(--wmw-muted)]">·</span>
                      ) : null}
                      <span className="text-[var(--wmw-muted)]">
                        {periodLabel(row.period)}{' '}
                      </span>
                      {row.status === 'available'
                        ? formatAnnualisedRate(row.annualisedRate)
                        : mwrReasonLabel(row.reason)}
                    </span>
                  ))}
                </p>
              </div>
            ) : null}
          </section>

          <section className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Heading size="sm" as="h3">
                {view.investable
                  ? copy.seriesHeading
                  : copy.seriesViewBalanceLabel}
              </Heading>
              {view.investable ? (
                <div
                  role="tablist"
                  aria-label={copy.seriesViewAriaLabel}
                  className="inline-flex w-fit rounded-md border border-[var(--border)] p-0.5"
                >
                  {SERIES_VIEWS.map((mode) => {
                    const active = seriesView === mode;
                    const label =
                      mode === 'balance'
                        ? copy.seriesViewBalanceLabel
                        : copy.seriesViewPerformanceLabel;
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSeriesView(mode)}
                        className={cn(
                          'rounded-[5px] px-2.5 py-1 font-body text-xs transition-colors',
                          active
                            ? 'bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] font-medium text-[var(--wmw-accent)]'
                            : 'text-[var(--wmw-muted)] hover:text-[var(--foreground)]',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {!view.investable || seriesView === 'balance' ? (
              view.balanceHistory.length === 0 ? (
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
              )
            ) : view.returnHistory.length === 0 ? (
              <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
                {copy.seriesEmptyLabel}
              </Text>
            ) : (
              <WmwSeriesChart
                size="compact"
                points={view.returnHistory.map((point) => ({
                  label: formatIsoDate(point.date),
                  value: point.cumulativeReturn,
                }))}
                ariaLabel={copy.performanceChartAriaLabel}
                formatValue={formatAnnualisedRate}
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
