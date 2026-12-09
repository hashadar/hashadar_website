import type { ComponentProps } from 'react';
import { Heading, Text } from '@/components/ui';
import {
  formatSignedGbp,
  formatSignedRate,
  WmwAccountDetailHeader,
  WmwAccountMetadata,
  WmwCashflowSummary,
} from '@/components/sections/labs/wmw/wmw-account-detail-parts';
import { momDeltaClassName } from '@/components/sections/labs/wmw/wmw-dense-table';
import { WmwPairSubline } from '@/components/sections/labs/wmw/wmw-pair-subline';
import { fillTemplate } from '@/components/sections/labs/wmw/wmw-chart-kit';
import {
  WmwBandChart,
  WmwBarChart,
  WmwLineChart,
  WmwScatter,
} from '@/components/sections/labs/wmw/wmw-pair-charts';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { wmw } from '@/data';
import type {
  WmwAccountDetailView,
  WmwPairDetail as WmwPairDetailModel,
  WmwPairLegDetail,
} from '@/lib/wmw/account-detail-view';
import {
  formatAnnualisedRate,
  formatCalendarMonth,
  formatGbp,
  formatIsoDate,
  formatMileage,
  formatQuantity,
} from '@/lib/wmw/format';
import type { WmwPairAnalytics } from '@/lib/wmw/pair-analytics';
import { cn } from '@/lib/utils';

type ReadyView = Extract<WmwAccountDetailView, { status: 'ready' }>;

export type WmwPairDetailProps = {
  view: ReadyView;
  pair: WmwPairDetailModel;
  neighbours?: ComponentProps<typeof WmwAccountDetailHeader>['neighbours'];
  /** Derived series for the charts; null when the pair has no asset history. */
  analytics?: WmwPairAnalytics | null;
};

function LegSeries({ leg }: { leg: WmwPairLegDetail }) {
  const copy = wmw.accountDetail;
  const name = leg.account.accountName;
  const roleLabel =
    leg.role === 'asset' ? copy.legAssetLabel : copy.legLiabilityLabel;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Heading size="sm" as="h3">
          {name}
        </Heading>
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {roleLabel}
          <span className="ml-2 font-mono tabular-nums text-[var(--foreground)]">
            {leg.latestBalance === null
              ? '—'
              : formatGbp(leg.latestBalance, true)}
          </span>
        </p>
      </div>

      {leg.balanceHistory.length === 0 ? (
        <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
          {copy.seriesEmptyLabel}
        </Text>
      ) : (
        <WmwSeriesChart
          size="compact"
          points={leg.balanceHistory.map((point) => ({
            label: formatIsoDate(point.date),
            value: point.balance,
          }))}
          ariaLabel={`${copy.balanceChartAriaLabel}: ${name}`}
          formatValue={(value) => formatGbp(value)}
          formatHoverValue={(value) => formatGbp(value, true)}
        />
      )}

      {leg.unitsHistory ? (
        <div className="space-y-2">
          <Heading size="sm" as="h4">
            {copy.unitsHeading}
          </Heading>
          <WmwSeriesChart
            size="compact"
            points={leg.unitsHistory.map((point) => ({
              label: formatIsoDate(point.date),
              value: point.value,
            }))}
            ariaLabel={`${copy.unitsChartAriaLabel}: ${name}`}
            formatValue={formatQuantity}
          />
        </div>
      ) : null}

      {leg.mileageHistory ? (
        <div className="space-y-2">
          <Heading size="sm" as="h4">
            {copy.mileageHeading}
          </Heading>
          <WmwSeriesChart
            size="compact"
            points={leg.mileageHistory.map((point) => ({
              label: formatIsoDate(point.date),
              value: point.value,
            }))}
            ariaLabel={`${copy.mileageChartAriaLabel}: ${name}`}
            formatValue={formatMileage}
          />
        </div>
      ) : null}
    </section>
  );
}

function pct(value: number): string {
  return formatAnnualisedRate(value);
}

function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 border-t border-[var(--border)] pt-2">
      <dt className="font-body text-xs text-[var(--wmw-muted)]">{label}</dt>
      <dd className="mt-0.5 font-mono text-lg tabular-nums text-[var(--foreground)] sm:text-xl">
        {value}
        {note ? (
          <span className="block font-body text-xs text-[var(--wmw-muted)]">
            {note}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function Section({
  heading,
  description,
  children,
}: {
  heading: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-2 border-t border-[var(--border)] pt-3">
      <h3 className="font-body text-sm font-medium text-[var(--foreground)]">
        {heading}
      </h3>
      {description ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">{description}</p>
      ) : null}
      {children}
    </section>
  );
}

function milestoneText(
  milestone: WmwPairAnalytics['milestones'][number],
): string {
  const copy = wmw.charts.pair;
  return milestone.kind === 'equity'
    ? fillTemplate(copy.milestoneEquity, { amount: formatGbp(milestone.threshold) })
    : fillTemplate(copy.milestoneLtv, { pct: pct(milestone.threshold) });
}

/** Charts for a pair: one value/loan/equity chart, then the panels that fit the asset. */
function WmwPairInsights({ analytics }: { analytics: WmwPairAnalytics }) {
  const copy = wmw.charts.pair;
  const last = analytics.months.length - 1;
  const isProperty = analytics.kind === 'property';
  const debtLabel = isProperty ? copy.seriesMortgage : copy.seriesDebt;
  const monthLabel = (m: string) => formatCalendarMonth(m);
  const lastLtv = analytics.ltv[last];
  const yearAgo = Math.max(0, last - 12);
  const equity12m = analytics.equity[last]! - analytics.equity[yearAgo]!;

  const retained = (
    <Section heading={copy.retainedHeading} description={copy.retainedDescription}>
      <WmwLineChart
        points={analytics.months.map((m, i) => ({
          label: monthLabel(m),
          value: analytics.retained[i]!,
        }))}
        ariaLabel={copy.retainedAriaLabel}
        formatValue={pct}
        valueHeader={copy.retainedHeading}
      />
    </Section>
  );
  const mileage = (
    <Section heading={copy.mileageHeading} description={copy.mileageDescription}>
      <WmwScatter
        points={analytics.months.flatMap((m, i) =>
          analytics.mileage[i] === null
            ? []
            : [{ x: analytics.mileage[i]!, y: analytics.value[i]!, label: monthLabel(m) }],
        )}
        ariaLabel={copy.mileageAriaLabel}
        formatX={formatMileage}
        formatY={(v) => formatGbp(v)}
        xHeader={copy.mileageColumn}
        yHeader={copy.seriesValue}
      />
    </Section>
  );
  const paydown = (
    <Section heading={copy.paydownHeading} description={copy.paydownDescription}>
      {analytics.repaidShare !== null ? (
        <p className="font-body text-sm">
          <span className="font-mono tabular-nums">
            {fillTemplate(copy.leftLabel, { amount: formatGbp(analytics.debt[last]!) })}
          </span>{' '}
          <span className="text-[var(--wmw-muted)]">
            {fillTemplate(copy.repaidLabel, { pct: pct(analytics.repaidShare) })}
          </span>
        </p>
      ) : null}
      <WmwBarChart
        labels={analytics.paydown.map((p) => monthLabel(p.month))}
        series={[{ key: 'paydown', label: copy.seriesPaydown, fill: 'var(--wmw-accent)', values: analytics.paydown.map((p) => p.value) }]}
        average={analytics.paydownAveragePerMonth}
        ariaLabel={copy.paydownAriaLabel}
      />
      {analytics.monthsToClear !== null && analytics.paydownAveragePerMonth !== null ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {fillTemplate(copy.pacingNote, {
            months: analytics.monthsToClear,
            amount: formatGbp(analytics.paydownAveragePerMonth),
          })}
        </p>
      ) : null}
    </Section>
  );
  const ltv = (
    <Section heading={copy.ltvHeading} description={copy.ltvDescription}>
      <WmwLineChart
        points={analytics.months.flatMap((m, i) =>
          analytics.ltv[i] === null ? [] : [{ label: monthLabel(m), value: analytics.ltv[i]! }],
        )}
        ariaLabel={copy.ltvAriaLabel}
        formatValue={pct}
        valueHeader={copy.ltvHeading}
      />
    </Section>
  );
  const attribution = (
    <Section heading={copy.attributionHeading} description={copy.attributionDescription}>
      {analytics.attribution.length === 0 ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">{copy.attributionEmpty}</p>
      ) : (
        <>
          <ul className="flex gap-4 font-body text-xs">
            <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 bg-[var(--wmw-accent)]" />{copy.seriesPaydown}</li>
            <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 bg-[var(--foreground)]" />{copy.seriesPrice}</li>
          </ul>
          <WmwBarChart
            labels={analytics.attribution.map((a) => monthLabel(a.month))}
            series={[
              { key: 'paydown', label: copy.seriesPaydown, fill: 'var(--wmw-accent)', values: analytics.attribution.map((a) => a.paydown) },
              { key: 'price', label: copy.seriesPrice, fill: 'var(--foreground)', values: analytics.attribution.map((a) => a.price) },
            ]}
            ariaLabel={copy.attributionAriaLabel}
          />
        </>
      )}
    </Section>
  );
  const milestones = (
    <Section heading={copy.milestonesHeading}>
      {analytics.milestones.length === 0 ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">{copy.milestonesEmpty}</p>
      ) : (
        <ul className="divide-y divide-[var(--border)] font-body text-sm">
          {analytics.milestones.map((m) => (
            <li key={`${m.kind}-${m.threshold}`} className="flex gap-3 py-1.5">
              <span className="w-20 shrink-0 text-xs text-[var(--wmw-muted)]">{monthLabel(m.month)}</span>
              <span>{milestoneText(m)}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );

  const panels =
    analytics.kind === 'vehicle'
      ? [retained, mileage, paydown]
      : isProperty
        ? [ltv, attribution, milestones]
        : [retained, paydown, milestones];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
        <Metric label={copy.seriesValue} value={formatGbp(analytics.value[last]!)} />
        <Metric label={debtLabel} value={formatGbp(analytics.debt[last]!)} />
        <Metric label={copy.seriesEquity} value={formatGbp(analytics.equity[last]!)} />
        <Metric label={copy.kpiLtv} value={lastLtv === null || lastLtv === undefined ? '—' : pct(lastLtv)} />
        {analytics.kind === 'vehicle' && analytics.valueLostPerMonth !== null ? (
          <Metric label={copy.kpiValueLost} value={formatGbp(analytics.valueLostPerMonth)} />
        ) : null}
        {analytics.kind === 'vehicle' && analytics.depreciationPerMile !== null ? (
          <Metric label={copy.kpiPerMile} value={formatGbp(analytics.depreciationPerMile, true)} note={copy.kpiPerMileNote} />
        ) : null}
        {last > 0 ? (
          <Metric label={copy.kpiEquity12m} value={formatSignedGbp(equity12m)} />
        ) : null}
      </dl>

      <Section
        heading={copy.bandHeading}
        description={isProperty ? copy.bandDescriptionStack : copy.bandDescriptionLines}
      >
        <WmwBandChart
          months={analytics.months}
          value={analytics.value}
          debt={analytics.debt}
          equity={analytics.equity}
          mode={isProperty ? 'stack' : 'lines'}
          ariaLabel={copy.bandAriaLabel}
          valueLabel={copy.seriesValue}
          debtLabel={debtLabel}
          equityLabel={copy.seriesEquity}
        />
      </Section>

      <div className="grid gap-x-8 gap-y-6 xl:grid-cols-3">
        {panels.map((panel, i) => (
          <div key={i} className="min-w-0">{panel}</div>
        ))}
      </div>
    </div>
  );
}

/** Combined detail for Paired Accounts, keyed on the asset Account. */
export function WmwPairDetail({
  view,
  pair,
  neighbours,
  analytics = null,
}: WmwPairDetailProps) {
  const copy = wmw.accountDetail;
  const isProperty = pair.legs.some(
    (leg) => leg.category.categoryId === 'CAT_PROPERTY',
  );

  return (
    <div className="space-y-4">
      <WmwAccountDetailHeader
        name={view.account.accountName}
        asOf={view.asOf}
        neighbours={neighbours}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4">
          <section className="space-y-1">
            <p className="font-body text-[0.65rem] uppercase tracking-[0.08em] text-[var(--wmw-muted)]">
              {copy.pairEquityLabel}
            </p>
            <p className="font-mono text-2xl tabular-nums text-[var(--foreground)]">
              {pair.equity === null ? '—' : formatGbp(pair.equity, true)}
            </p>
            <p
              className={cn(
                'flex flex-wrap gap-x-3 font-mono text-sm tabular-nums',
                momDeltaClassName(pair.equityMomDelta),
              )}
            >
              <span>
                {pair.equityMomDelta === null
                  ? '—'
                  : formatSignedGbp(pair.equityMomDelta)}
              </span>
              <span>
                {pair.equityMomPct === null
                  ? '—'
                  : formatSignedRate(pair.equityMomPct)}
              </span>
            </p>
            {pair.equity === null ? null : (
              <WmwPairSubline
                assetTotal={pair.assetTotal}
                liabilityTotal={pair.liabilityTotal}
              />
            )}
            {isProperty && pair.assetTotal > 0 ? (
              <p className="font-body text-xs text-[var(--wmw-muted)]">
                {copy.loanToValueLabel}{' '}
                <span className="font-mono tabular-nums text-[var(--foreground)]">
                  {formatAnnualisedRate(pair.liabilityTotal / pair.assetTotal)}
                </span>
              </p>
            ) : null}
          </section>

          {analytics ? (
            <WmwPairInsights analytics={analytics} />
          ) : (
            <Text variant="muted" className="!text-[var(--wmw-muted)] text-sm">
              {copy.seriesEmptyLabel}
            </Text>
          )}

          <details className="border-t border-[var(--border)] pt-3">
            <summary className="cursor-pointer font-body text-sm font-medium">
              {wmw.charts.pair.rawHeading}
            </summary>
            <div className="mt-4 space-y-6">
              {pair.legs.map((leg) => (
                <LegSeries key={leg.account.accountId} leg={leg} />
              ))}
            </div>
          </details>
        </div>

        <aside className="space-y-5 border-t border-[var(--border)] pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          {pair.legs.map((leg) => (
            <div key={leg.account.accountId} className="space-y-4">
              <section className="space-y-2">
                <Heading size="sm" as="h3">
                  {leg.account.accountName}
                </Heading>
                <WmwAccountMetadata
                  account={leg.account}
                  category={leg.category}
                />
              </section>
              <section className="space-y-2">
                <Heading size="sm" as="h4">
                  {copy.cashflowsHeading}
                </Heading>
                <WmwCashflowSummary summary={leg.cashflowSummary} />
              </section>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
