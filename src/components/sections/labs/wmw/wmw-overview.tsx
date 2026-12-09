'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Heading, Text } from '@/components/ui';
import { WmwClassArea } from '@/components/sections/labs/wmw/wmw-class-area';
import { WmwFilterBar } from '@/components/sections/labs/wmw/wmw-filter-bar';
import { WmwHoldingsTable } from '@/components/sections/labs/wmw/wmw-holdings-table';
import { WmwKpiStrip } from '@/components/sections/labs/wmw/wmw-kpi-strip';
import { WmwMovers } from '@/components/sections/labs/wmw/wmw-movers';
import {
  useWmwData,
  withWmwData,
} from '@/components/sections/labs/wmw/wmw-provider';
import { WmwTreemap } from '@/components/sections/labs/wmw/wmw-treemap';
import { WmwWaterfallChart } from '@/components/sections/labs/wmw/wmw-waterfall';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { WmwOverviewSkeleton } from '@/components/sections/labs/wmw/wmw-skeleton';
import { momDeltaClassName } from '@/components/sections/labs/wmw/wmw-dense-table';
import { wmw } from '@/data';
import type { WmwFacade } from '@/lib/wmw/facade';
import {
  formatAnnualisedRate,
  formatAsOf,
  formatCalendarMonth,
  formatGbp,
  formatRelativeAsOf,
} from '@/lib/wmw/format';
import {
  buildWmwMovers,
  buildWmwOverviewView,
  sliceHistoryByPeriod,
  type WmwPeriod,
} from '@/lib/wmw/overview-view';
import {
  applyExclusions,
  excludedForPreset,
  listHoldings,
  matchPreset,
  sanitiseExclusions,
  type WmwPreset,
} from '@/lib/wmw/selection';
import { buildWmwWaterfall } from '@/lib/wmw/waterfall';
import type { CalendarMonth } from '@/lib/wmw/types';
import { cn } from '@/lib/utils';

const PERIODS: WmwPeriod[] = ['1Y', '3Y', 'Max'];
const MONTH_PARAM = 'month';
const MONTH_PATTERN = /^\d{4}-\d{2}$/;
const HIDE_PARAM = 'hide';
type ChartMode = 'class' | 'total';

export type WmwOverviewProps = {
  /** Injectable facade for Vitest; defaults to Amplify-backed client. */
  wmwClient?: WmwFacade;
};

/** Selected month lives in the URL (`?month=YYYY-MM`) so it survives navigation. */
function readMonthFromUrl(): CalendarMonth | null {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get(MONTH_PARAM);
  return value && MONTH_PATTERN.test(value) ? value : null;
}

function writeMonthToUrl(month: CalendarMonth | null) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (month) url.searchParams.set(MONTH_PARAM, month);
  else url.searchParams.delete(MONTH_PARAM);
  window.history.replaceState(window.history.state, '', url);
}

/** Hidden holdings live in the URL (`?hide=ID,ID`) so a view can be shared. */
function readHiddenFromUrl(): string[] {
  if (typeof window === 'undefined') return [];
  const value = new URLSearchParams(window.location.search).get(HIDE_PARAM);
  return value ? value.split(',').filter(Boolean) : [];
}

function writeHiddenToUrl(ids: Iterable<string>) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const list = [...ids];
  if (list.length) url.searchParams.set(HIDE_PARAM, list.join(','));
  else url.searchParams.delete(HIDE_PARAM);
  window.history.replaceState(window.history.state, '', url);
}

function periodLabel(period: WmwPeriod): string {
  if (period === '1Y') return wmw.overview.period1y;
  if (period === '3Y') return wmw.overview.period3y;
  return wmw.overview.periodMax;
}

function signedGbp(amount: number): string {
  const formatted = formatGbp(Math.abs(amount));
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `−${formatted}`;
  return formatted;
}

function signedRate(rate: number): string {
  const formatted = formatAnnualisedRate(Math.abs(rate));
  if (rate > 0) return `+${formatted}`;
  if (rate < 0) return `−${formatted}`;
  return formatted;
}

function WmwOverviewInner() {
  const copy = wmw.overview;
  const data = useWmwData();
  const { snapshot, status, refreshing, refreshError, refreshedAt } = data;
  const [selectedMonth, setSelectedMonthState] = useState<CalendarMonth | null>(
    () => readMonthFromUrl(),
  );
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => readHiddenFromUrl());
  const [chartMode, setChartMode] = useState<ChartMode>('class');
  const [accountQuery, setAccountQuery] = useState('');
  const [period, setPeriod] = useState<WmwPeriod>('Max');
  const [now, setNow] = useState(() => Date.now());
  const [dismissedRefreshAt, setDismissedRefreshAt] = useState<number | null>(
    null,
  );
  const showRefreshed =
    refreshedAt !== null && dismissedRefreshAt !== refreshedAt;

  useEffect(() => {
    if (refreshedAt === null) return;
    const timer = window.setTimeout(() => {
      setDismissedRefreshAt(refreshedAt);
      setNow(Date.now());
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [refreshedAt]);

  function setSelectedMonth(month: CalendarMonth | null) {
    setSelectedMonthState(month);
    writeMonthToUrl(month);
  }

  // Everything below derives in memory from the shared Snapshot and the
  // selected holdings; switching holdings never re-reads the Workbook.
  const holdings = useMemo(() => (snapshot ? listHoldings(snapshot) : []), [snapshot]);
  const excluded = useMemo(
    () => sanitiseExclusions(holdings, hiddenIds),
    [holdings, hiddenIds],
  );
  const scopedSnapshot = useMemo(
    () => (snapshot ? applyExclusions(snapshot, excluded) : null),
    [snapshot, excluded],
  );
  const fullView = useMemo(
    () => (snapshot ? buildWmwOverviewView(snapshot, { selectedMonth }) : null),
    [snapshot, selectedMonth],
  );
  const view = useMemo(
    () =>
      scopedSnapshot
        ? buildWmwOverviewView(scopedSnapshot, { selectedMonth })
        : null,
    [scopedSnapshot, selectedMonth],
  );
  const snapshotForRows = scopedSnapshot;

  const colorIndexByClass = useMemo(() => {
    const map = new Map<string, number>();
    (fullView?.classRows ?? []).forEach((row, i) => map.set(row.class, i));
    return map;
  }, [fullView]);

  const filterHoldings = useMemo(() => {
    const valueById = new Map(
      (fullView?.accountRows ?? []).map((row) => [row.accountId, row]),
    );
    return holdings.map((holding) => {
      const row = valueById.get(holding.id);
      return {
        id: holding.id,
        name: holding.name,
        valueLabel: row ? formatGbp(row.contribution) : '',
        colorIndex: colorIndexByClass.get(holding.class) ?? 0,
      };
    });
  }, [holdings, fullView, colorIndexByClass]);

  const activePreset = useMemo(() => matchPreset(holdings, excluded), [holdings, excluded]);

  function commitHidden(next: Iterable<string>) {
    const list = [...next];
    setHiddenIds(list);
    writeHiddenToUrl(list);
  }
  function toggleHolding(id: string) {
    const next = new Set(excluded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    commitHidden(next);
  }
  function applyPreset(preset: WmwPreset) {
    commitHidden(excludedForPreset(holdings, preset));
  }

  const waterfall = useMemo(
    () =>
      scopedSnapshot && view?.selectedMonth
        ? buildWmwWaterfall(scopedSnapshot, view.selectedMonth)
        : null,
    [scopedSnapshot, view],
  );
  const treemapHoldings = useMemo(
    () =>
      (view?.accountRows ?? []).map((row) => ({
        id: row.accountId,
        name: row.accountName,
        value: row.contribution,
        colorIndex: colorIndexByClass.get(row.class) ?? 0,
      })),
    [view, colorIndexByClass],
  );
  const classHistoryPoints = useMemo(
    () => (view ? sliceHistoryByPeriod(view.classHistory, period) : []),
    [view, period],
  );

  const filteredRows = useMemo(() => {
    if (!view) return [];
    if (!accountQuery.trim() || !snapshotForRows) return view.accountRows;
    return buildWmwOverviewView(snapshotForRows, { selectedMonth, accountQuery })
      .accountRows;
  }, [view, snapshotForRows, selectedMonth, accountQuery]);

  const movers = useMemo(
    () => (view ? buildWmwMovers(view.accountRows) : { up: [], down: [] }),
    [view],
  );

  const chartPoints = useMemo(
    () => (view ? sliceHistoryByPeriod(view.history, period) : []),
    [view, period],
  );
  const markerIndex = useMemo(() => {
    if (!view?.selectedMonth) return null;
    const index = chartPoints.findIndex((p) => p.month === view.selectedMonth);
    return index === -1 ? null : index;
  }, [view, chartPoints]);

  if (status === 'loading') {
    return <WmwOverviewSkeleton label={copy.loadingLabel} />;
  }

  if (status === 'error') {
    return (
      <div role="alert" className="max-w-md space-y-3">
        <Text variant="muted" className="!text-[var(--wmw-muted)]">{copy.errorLabel}</Text>
        <Button type="button" variant="outline" size="xs" onClick={data.retry}>
          {copy.retryLabel}
        </Button>
      </div>
    );
  }

  const headline = view?.kpis?.month ?? null;
  const net = view?.displayMonth?.total ?? null;
  const netMetric =
    view && view.displayMonth
      ? {
          delta: view.kpis ? view.kpis.netWorth.momDelta : null,
          pct: view.kpis ? view.kpis.netWorth.momPct : null,
        }
      : { delta: null, pct: null };
  const monthOptions = view?.months ?? [];
  const warnings = view?.warnings ?? [];

  return (
    <div className="space-y-7">
      <header className="flex flex-col gap-3 border-b border-[var(--border)] pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-0.5">
          <Heading size="sm" as="h2">
            {copy.heading}
          </Heading>
          <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
            {copy.asOfLabel}:{' '}
            <span
              className="tabular-nums"
              title={view ? formatAsOf(view.asOf) : undefined}
            >
              {view
                ? formatRelativeAsOf(view.asOf, now)
                : copy.asOfUnknownLabel}
            </span>
          </Text>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {view && monthOptions.length > 0 ? (
            <label className="flex flex-col gap-0.5 font-body text-xs text-[var(--wmw-muted)]">
              {copy.monthSlicerLabel}
              <select
                className="min-w-[8.5rem] rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-sm text-[var(--foreground)]"
                value={view.selectedMonth ?? ''}
                onChange={(event) =>
                  setSelectedMonth(
                    event.target.value === monthOptions[monthOptions.length - 1]
                      ? null
                      : (event.target.value as CalendarMonth),
                  )
                }
              >
                {monthOptions.map((month) => (
                  <option key={month} value={month}>
                    {formatCalendarMonth(month)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              void data.refresh();
            }}
            disabled={refreshing}
            aria-busy={refreshing}
          >
            {refreshing ? copy.refreshingLabel : copy.refreshLabel}
          </Button>
        </div>
      </header>

      <div aria-live="polite" className="empty:hidden">
        {showRefreshed && !refreshError ? (
          <p className="font-body text-sm text-[var(--wmw-gain)]">
            {copy.refreshedLabel}
          </p>
        ) : null}
      </div>

      {refreshError ? (
        <div
          role="alert"
          className="rounded-md border border-[color-mix(in_oklab,var(--wmw-loss)_40%,var(--border))] px-3 py-2"
        >
          <Text className="text-sm">{refreshError}</Text>
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <details className="rounded-md border border-[var(--border)] px-3 py-2">
          <summary className="cursor-pointer font-body text-sm text-[var(--foreground)]">
            {copy.warningsLabel} ({warnings.length})
          </summary>
          <Text variant="muted" className="!text-[var(--wmw-muted)] mt-1 text-sm">
            {copy.warningsDescription}
          </Text>
          <ul className="mt-2 list-disc space-y-1 pl-5 font-body text-sm text-[var(--foreground)]">
            {warnings.map((warning, index) => (
              <li key={`${warning.code}-${index}`}>{warning.message}</li>
            ))}
          </ul>
        </details>
      ) : null}

      {!view ? (
        <div className="max-w-xl space-y-1">
          <Heading size="sm" as="h3">
            {copy.emptyHeading}
          </Heading>
          <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
            {copy.emptyDescription}
          </Text>
        </div>
      ) : (
        <>
          <WmwFilterBar
            holdings={filterHoldings}
            excluded={excluded}
            activePreset={activePreset}
            onToggle={toggleHolding}
            onPreset={applyPreset}
          />

          <section aria-labelledby="wmw-hero-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3
                  id="wmw-hero-heading"
                  className="font-body text-sm text-[var(--wmw-muted)]"
                >
                  {copy.historyHeading}
                  {headline ? ` · ${formatCalendarMonth(headline)}` : ''}
                </h3>
                {net === null ? (
                  <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
                    {copy.netWorthEmptyLabel}
                  </Text>
                ) : (
                  <>
                    <p className="font-mono text-4xl font-medium tabular-nums tracking-tight text-[var(--foreground)] sm:text-5xl">
                      {formatGbp(net)}
                    </p>
                    <p
                      className={cn(
                        'mt-1 flex flex-wrap items-baseline gap-x-2.5 font-mono text-sm tabular-nums',
                        momDeltaClassName(netMetric.delta),
                      )}
                    >
                      {netMetric.delta === null ? (
                        <span>—</span>
                      ) : (
                        <>
                          <span aria-hidden>
                            {netMetric.delta > 0
                              ? '▲'
                              : netMetric.delta < 0
                                ? '▼'
                                : ''}
                          </span>
                          <span>{signedGbp(netMetric.delta)}</span>
                          <span>
                            {netMetric.pct === null
                              ? '—'
                              : signedRate(netMetric.pct)}
                          </span>
                          <span className="font-body text-xs text-[var(--wmw-muted)]">
                            {copy.heroChangeLabel}
                          </span>
                          <span className="sr-only">
                            {netMetric.delta === 0
                              ? copy.unchangedLabel
                              : netMetric.delta > 0
                                ? copy.upLabel
                                : copy.downLabel}
                          </span>
                        </>
                      )}
                    </p>
                  </>
                )}
              </div>
              <div
                role="group"
                aria-label={copy.periodSelectorAriaLabel}
                className="inline-flex w-fit rounded-md border border-[var(--border)] p-0.5"
              >
                {PERIODS.map((option) => {
                  const active = period === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPeriod(option)}
                      className={cn(
                        'rounded-[5px] px-2.5 py-1 font-body text-xs transition-colors',
                        active
                          ? 'bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] font-medium text-[var(--wmw-accent)]'
                          : 'text-[var(--wmw-muted)] hover:text-[var(--foreground)]',
                      )}
                    >
                      {periodLabel(option)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="group"
              aria-label={wmw.charts.classArea.modeAriaLabel}
              className="flex gap-4 font-body text-xs"
            >
              {(['class', 'total'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={chartMode === mode}
                  onClick={() => setChartMode(mode)}
                  className={cn(
                    'border-b pb-0.5 transition-colors',
                    chartMode === mode
                      ? 'border-[var(--foreground)] font-medium text-[var(--foreground)]'
                      : 'border-transparent text-[var(--wmw-muted)] hover:text-[var(--foreground)]',
                  )}
                >
                  {mode === 'class'
                    ? wmw.charts.classArea.modeClass
                    : wmw.charts.classArea.modeTotal}
                </button>
              ))}
            </div>

            {chartPoints.length === 0 ? (
              <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
                {copy.historyEmptyLabel}
              </Text>
            ) : chartMode === 'class' ? (
              <WmwClassArea
                history={classHistoryPoints}
                markerMonth={view.selectedMonth}
                colorIndexByClass={colorIndexByClass}
              />
            ) : (
              <WmwSeriesChart
                points={chartPoints.map((p) => ({
                  label: formatCalendarMonth(p.month),
                  value: p.total,
                }))}
                ariaLabel={copy.historyChartAriaLabel}
                formatValue={(value) => formatGbp(value)}
                markerIndex={markerIndex}
                tableToggleLabel={copy.chartTableToggleLabel}
                tableHeaders={[
                  copy.chartTablePeriodHeader,
                  copy.chartTableValueHeader,
                ]}
              />
            )}
          </section>

          {view.kpis ? (
            <WmwKpiStrip
              kpis={view.kpis}
              labels={{
                cashSavings: copy.kpiCashSavingsLabel,
                generalInvestments: copy.kpiGeneralInvestmentsLabel,
                retirement: copy.kpiRetirementLabel,
                property: copy.kpiPropertyLabel,
              }}
            />
          ) : null}

          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
            <section aria-labelledby="wmw-waterfall-heading" className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3
                id="wmw-waterfall-heading"
                className="font-body text-sm font-medium text-[var(--foreground)]"
              >
                {wmw.charts.waterfall.heading}
              </h3>
              <WmwWaterfallChart data={waterfall} />
            </section>
            <section aria-labelledby="wmw-treemap-heading" className="space-y-3 border-t border-[var(--border)] pt-4">
              <h3
                id="wmw-treemap-heading"
                className="font-body text-sm font-medium text-[var(--foreground)]"
              >
                {wmw.charts.treemap.heading}
              </h3>
              <p className="font-body text-xs text-[var(--wmw-muted)]">
                {wmw.charts.treemap.description}
              </p>
              <WmwTreemap holdings={treemapHoldings} />
            </section>
          </div>

          <WmwMovers up={movers.up} down={movers.down} />

          <WmwHoldingsTable
            classRows={view.classRows}
            accountRows={filteredRows}
            query={accountQuery}
            onQueryChange={setAccountQuery}
          />
        </>
      )}
    </div>
  );
}

export const WmwOverview = withWmwData<WmwOverviewProps>(WmwOverviewInner);
