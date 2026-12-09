import type { ComponentProps } from 'react';
import { Heading } from '@/components/ui';
import {
  formatSignedGbp,
  WmwAccountDetailHeader,
  WmwAccountMetadata,
  WmwCashflowSummary,
} from '@/components/sections/labs/wmw/wmw-account-detail-parts';
import {
  Legend,
  Metric,
  Section,
} from '@/components/sections/labs/wmw/wmw-detail-blocks';
import { WmwAreaChart } from '@/components/sections/labs/wmw/wmw-area-chart';
import { fillTemplate } from '@/components/sections/labs/wmw/wmw-chart-kit';
import {
  WmwBarChart,
  WmwLineChart,
} from '@/components/sections/labs/wmw/wmw-pair-charts';
import { WmwSeriesChart } from '@/components/sections/labs/wmw/wmw-series-chart';
import { wmw } from '@/data';
import type { WmwAccountDetailView } from '@/lib/wmw/account-detail-view';
import type { WmwInvestmentAnalytics } from '@/lib/wmw/account-analytics';
import {
  formatAnnualisedRate,
  formatCalendarMonth,
  formatGbp,
  formatIsoDate,
  formatQuantity,
} from '@/lib/wmw/format';
import type { MwrPeriod, MwrUnavailableReason } from '@/lib/wmw/mwr';

type ReadyView = Extract<WmwAccountDetailView, { status: 'ready' }>;

export type WmwInvestmentDetailProps = {
  view: ReadyView;
  analytics: WmwInvestmentAnalytics | null;
  neighbours?: ComponentProps<typeof WmwAccountDetailHeader>['neighbours'];
};

function signedRate(rate: number): string {
  const text = formatAnnualisedRate(Math.abs(rate));
  return rate > 0 ? `+${text}` : rate < 0 ? `−${text}` : text;
}

function periodLabel(period: MwrPeriod): string {
  const copy = wmw.overview;
  if (period === 'YTD') return copy.periodYtd;
  if (period === '3M') return copy.period3m;
  if (period === '1Y') return copy.period1y;
  return copy.periodMax;
}

function ReturnBars({ view }: { view: ReadyView }) {
  const copy = wmw.charts.invest;
  const reasonLabel = (reason: MwrUnavailableReason) =>
    wmw.overview.mwrReasons[reason] ?? wmw.overview.mwrUnavailableLabel;
  const rates = view.mwr.flatMap((row) =>
    row.status === 'available' ? [Math.abs(row.annualisedRate)] : [],
  );
  const scale = Math.max(...rates, 0.01);
  return (
    <ul
      aria-label={copy.returnAriaLabel}
      className="space-y-3 font-body text-sm"
    >
      {view.mwr.map((row) => (
        <li key={row.period} className="flex items-center gap-3">
          <span className="w-10 shrink-0 text-[var(--wmw-muted)]">
            {periodLabel(row.period)}
          </span>
          {row.status === 'available' ? (
            <>
              <span
                aria-hidden
                className="relative h-3 flex-1 bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]"
              >
                <span
                  className="absolute left-0 top-0 h-3"
                  style={{
                    width: `${Math.max(2, (Math.abs(row.annualisedRate) / scale) * 100)}%`,
                    background:
                      row.annualisedRate >= 0
                        ? 'var(--wmw-gain)'
                        : 'var(--wmw-loss)',
                  }}
                />
              </span>
              <span className="w-20 shrink-0 text-right font-mono tabular-nums">
                {signedRate(row.annualisedRate)}
              </span>
            </>
          ) : (
            <span className="text-xs text-[var(--wmw-muted)]">
              {reasonLabel(row.reason)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Sources({ analytics }: { analytics: WmwInvestmentAnalytics }) {
  const copy = wmw.charts.invest;
  const { personal, taxRelief, withdrawn } = analytics.sources;
  const total = personal + taxRelief;
  return (
    <Section
      heading={copy.sourcesHeading}
      description={copy.sourcesDescription}
    >
      {total > 0 ? (
        <div className="space-y-2">
          <div aria-hidden className="flex h-3 gap-0.5">
            <span
              style={{
                width: `${(personal / total) * 100}%`,
                background: 'var(--foreground)',
              }}
            />
            {taxRelief > 0 ? (
              <span
                style={{
                  width: `${(taxRelief / total) * 100}%`,
                  background: 'var(--wmw-accent)',
                }}
              />
            ) : null}
          </div>
          <Legend
            items={[
              {
                label: `${copy.sourcePersonal} ${formatGbp(personal)}`,
                color: 'var(--foreground)',
              },
              ...(taxRelief > 0
                ? [
                    {
                      label: `${copy.sourceTaxRelief} ${formatGbp(taxRelief)}`,
                      color: 'var(--wmw-accent)',
                    },
                  ]
                : []),
              ...(withdrawn > 0
                ? [
                    {
                      label: `${copy.sourceWithdrawn} ${formatGbp(withdrawn)}`,
                      color: 'var(--wmw-muted)',
                    },
                  ]
                : []),
            ]}
          />
        </div>
      ) : null}
      {analytics.recentContributions.length === 0 ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {copy.recentEmpty}
        </p>
      ) : (
        <>
          <h4 className="pt-1 font-body text-xs font-medium">
            {copy.recentHeading}
          </h4>
          <ul className="divide-y divide-[var(--border)] font-body text-sm">
            {analytics.recentContributions.map((c, i) => (
              <li key={`${c.date}-${i}`} className="flex gap-3 py-1.5">
                <span className="w-24 shrink-0 text-xs text-[var(--wmw-muted)]">
                  {formatIsoDate(c.date)}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {c.description ||
                    (c.taxRelief ? copy.sourceTaxRelief : copy.sourcePersonal)}
                </span>
                <span className="font-mono tabular-nums">
                  {formatGbp(c.amount, true)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

/** Investment Account page: what went in, what it grew by, how bumpy it was. */
export function WmwInvestmentDetail({
  view,
  analytics,
  neighbours,
}: WmwInvestmentDetailProps) {
  const copy = wmw.charts.invest;
  const detail = wmw.accountDetail;

  const body = (() => {
    if (!analytics) {
      return (
        <p className="font-body text-sm text-[var(--wmw-muted)]">
          {copy.emptyLabel}
        </p>
      );
    }
    const last = analytics.months.length - 1;
    const months = analytics.months;
    const lastValue = analytics.value[last]!;
    const growth = analytics.growth[last]!;
    const recent = months.slice(1).slice(-12);
    const recentIdx = months
      .map((_, i) => i)
      .slice(1)
      .slice(-12);
    const pct = (v: number) => signedRate(v);
    return (
      <div className="space-y-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          <Metric label={copy.kpiValue} value={formatGbp(lastValue)} />
          <Metric
            label={copy.kpiContributed}
            value={formatGbp(analytics.contributed[last]!)}
            note={copy.kpiContributedNote}
          />
          <Metric
            label={copy.kpiGrowth}
            value={formatSignedGbp(growth)}
            tone={growth >= 0 ? 'gain' : 'loss'}
            note={
              analytics.growthOnContributed === null
                ? undefined
                : fillTemplate(copy.kpiGrowthNote, {
                    pct: pct(analytics.growthOnContributed),
                  })
            }
          />
          <Metric
            label={copy.kpiWorstFall}
            value={
              analytics.worstMonth
                ? pct(analytics.worstDrawdown)
                : copy.kpiNoFall
            }
            tone={analytics.worstMonth ? 'loss' : undefined}
            note={
              analytics.worstMonth
                ? fillTemplate(copy.kpiWorstFallNote, {
                    month: formatCalendarMonth(analytics.worstMonth),
                  })
                : undefined
            }
          />
          <Metric
            label={copy.kpiBelowPeak}
            value={
              analytics.currentDrawdown < -0.0005
                ? pct(analytics.currentDrawdown)
                : copy.kpiAtPeak
            }
            note={
              analytics.recoveredShare !== null &&
              analytics.currentDrawdown < -0.0005
                ? fillTemplate(copy.kpiBelowPeakNote, {
                    pct: formatAnnualisedRate(analytics.recoveredShare),
                  })
                : undefined
            }
          />
        </dl>

        <Section
          heading={copy.growthHeading}
          description={copy.growthDescription}
        >
          <Legend
            items={[
              { label: copy.seriesContributed, color: 'var(--wmw-muted)' },
              { label: copy.seriesGrowth, color: 'var(--wmw-gain)' },
              { label: copy.seriesBelow, color: 'var(--wmw-loss)' },
              {
                label: copy.seriesValue,
                color: 'var(--foreground)',
                kind: 'line',
              },
            ]}
          />
          <WmwAreaChart
            months={months}
            ariaLabel={copy.growthAriaLabel}
            formatTick={(v) => formatGbp(v)}
            minValue={0}
            layers={[
              {
                key: 'contributed',
                fill: 'var(--wmw-muted)',
                fillOpacity: 0.45,
                hi: analytics.contributed,
                lo: months.map(() => 0),
              },
              {
                key: 'gain',
                fill: 'var(--wmw-gain)',
                hi: analytics.value.map((v, i) =>
                  Math.max(v, analytics.contributed[i]!),
                ),
                lo: analytics.contributed,
              },
              {
                key: 'loss',
                fill: 'var(--wmw-loss)',
                hi: analytics.contributed,
                lo: analytics.value.map((v, i) =>
                  Math.min(v, analytics.contributed[i]!),
                ),
              },
            ]}
            lines={[
              {
                key: 'value',
                stroke: 'var(--foreground)',
                values: analytics.value,
              },
            ]}
            rows={[
              {
                label: copy.seriesValue,
                values: analytics.value,
                format: (v) => formatGbp(v),
              },
              {
                label: copy.seriesContributed,
                values: analytics.contributed,
                format: (v) => formatGbp(v),
              },
              {
                label: copy.seriesGrowth,
                values: analytics.growth,
                format: (v) => formatSignedGbp(v),
              },
            ]}
          />
        </Section>

        <div className="grid gap-x-8 gap-y-6 xl:grid-cols-3">
          <div className="min-w-0">
            <Section
              heading={copy.drawdownHeading}
              description={copy.drawdownDescription}
            >
              <WmwAreaChart
                months={months}
                height={190}
                ariaLabel={copy.drawdownAriaLabel}
                formatTick={(v) => formatAnnualisedRate(v)}
                minValue={-0.05}
                maxValue={0}
                layers={[
                  {
                    key: 'dd',
                    fill: 'var(--wmw-loss)',
                    fillOpacity: 0.3,
                    hi: months.map(() => 0),
                    lo: analytics.drawdown,
                  },
                ]}
                lines={[
                  {
                    key: 'dd',
                    stroke: 'var(--wmw-loss)',
                    values: analytics.drawdown,
                  },
                ]}
                rows={[
                  {
                    label: copy.seriesDrawdown,
                    values: analytics.drawdown,
                    format: (v) => formatAnnualisedRate(v),
                  },
                ]}
              />
            </Section>
          </div>
          <div className="min-w-0">
            <Section
              heading={copy.paidHeading}
              description={copy.paidDescription}
            >
              <Legend
                items={[
                  {
                    label: copy.seriesContributions,
                    color: 'var(--wmw-muted)',
                  },
                  { label: copy.seriesMarket, color: 'var(--wmw-gain)' },
                ]}
              />
              <WmwBarChart
                labels={recent.map((m) => formatCalendarMonth(m))}
                ariaLabel={copy.paidAriaLabel}
                series={[
                  {
                    key: 'flow',
                    label: copy.seriesContributions,
                    fill: 'var(--wmw-muted)',
                    values: recentIdx.map((i) => analytics.flow[i]!),
                  },
                  {
                    key: 'market',
                    label: copy.seriesMarket,
                    fill: 'var(--wmw-gain)',
                    values: recentIdx.map((i) => analytics.market[i]!),
                  },
                ]}
              />
            </Section>
          </div>
          <div className="min-w-0">
            <Section
              heading={copy.returnHeading}
              description={copy.returnDescription}
            >
              <ReturnBars view={view} />
            </Section>
          </div>
        </div>

        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
          <div className="min-w-0">
            <Sources analytics={analytics} />
          </div>
          {analytics.unitPrice.length > 0 ? (
            <div className="min-w-0">
              <Section
                heading={copy.unitPriceHeading}
                description={copy.unitPriceDescription}
              >
                <p className="font-body text-xs text-[var(--wmw-muted)]">
                  {fillTemplate(copy.unitsHeld, {
                    units: formatQuantity(
                      analytics.unitPrice[analytics.unitPrice.length - 1]!
                        .units,
                    ),
                  })}
                </p>
                <WmwLineChart
                  points={analytics.unitPrice.map((u) => ({
                    label: formatCalendarMonth(u.month),
                    value: u.price,
                  }))}
                  ariaLabel={copy.unitPriceAriaLabel}
                  formatValue={(v) => formatGbp(v)}
                  valueHeader={copy.unitPriceColumn}
                />
              </Section>
            </div>
          ) : null}
        </div>
      </div>
    );
  })();

  return (
    <div className="space-y-4">
      <WmwAccountDetailHeader
        name={view.account.accountName}
        asOf={view.asOf}
        neighbours={neighbours}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-4">
          {body}
          <details className="border-t border-[var(--border)] pt-3">
            <summary className="cursor-pointer font-body text-sm font-medium">
              {wmw.charts.pair.rawHeading}
            </summary>
            <div className="mt-4 space-y-3">
              {view.balanceHistory.length === 0 ? null : (
                <WmwSeriesChart
                  size="compact"
                  points={view.balanceHistory.map((p) => ({
                    label: formatIsoDate(p.date),
                    value: p.balance,
                  }))}
                  ariaLabel={detail.balanceChartAriaLabel}
                  formatValue={(v) => formatGbp(v)}
                  formatHoverValue={(v) => formatGbp(v, true)}
                />
              )}
            </div>
          </details>
        </div>
        <aside className="space-y-5 border-t border-[var(--border)] pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <section className="space-y-2">
            <Heading size="sm" as="h3">
              {detail.metadataHeading}
            </Heading>
            <WmwAccountMetadata
              account={view.account}
              category={view.category}
            />
          </section>
          <section className="space-y-2">
            <Heading size="sm" as="h3">
              {detail.cashflowsHeading}
            </Heading>
            <WmwCashflowSummary summary={view.cashflowSummary} />
          </section>
        </aside>
      </div>
    </div>
  );
}
