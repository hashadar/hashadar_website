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
import { wmw } from '@/data';
import type { WmwAccountDetailView } from '@/lib/wmw/account-detail-view';
import type { WmwCashAnalytics } from '@/lib/wmw/account-analytics';
import {
  formatAnnualisedRate,
  formatCalendarMonth,
  formatGbp,
} from '@/lib/wmw/format';

type ReadyView = Extract<WmwAccountDetailView, { status: 'ready' }>;

export type WmwCashDetailProps = {
  view: ReadyView;
  analytics: WmwCashAnalytics | null;
  neighbours?: ComponentProps<typeof WmwAccountDetailHeader>['neighbours'];
};

/** Cash Account page: balance, movement and share. Cash has no return line. */
export function WmwCashDetail({
  view,
  analytics,
  neighbours,
}: WmwCashDetailProps) {
  const copy = wmw.charts.cash;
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
    const lastShare = analytics.shareOfNetWorth[last];
    const hasOthers = analytics.otherNames.length > 0;
    const netWorthShares = analytics.shareOfNetWorth.map((s) => s);
    const marks = [
      {
        value: analytics.high12.value,
        label: fillTemplate(copy.highLabel, {
          amount: formatGbp(analytics.high12.value),
        }),
        stroke: 'var(--wmw-gain)',
      },
      ...(analytics.low12.value !== analytics.high12.value
        ? [
            {
              value: analytics.low12.value,
              label: fillTemplate(copy.lowLabel, {
                amount: formatGbp(analytics.low12.value),
              }),
              stroke: 'var(--wmw-loss)',
            },
          ]
        : []),
    ];
    const avg = analytics.averageChange;
    return (
      <div className="space-y-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
          <Metric
            label={copy.kpiBalance}
            value={formatGbp(analytics.balance[last]!)}
          />
          <Metric
            label={copy.kpiHigh}
            value={formatGbp(analytics.high12.value)}
            note={formatCalendarMonth(analytics.high12.month)}
          />
          <Metric
            label={copy.kpiLow}
            value={formatGbp(analytics.low12.value)}
            note={formatCalendarMonth(analytics.low12.month)}
          />
          {avg === null ? null : (
            <Metric
              label={copy.kpiAverage}
              value={formatSignedGbp(avg)}
              tone={avg >= 0 ? 'gain' : 'loss'}
              note={copy.kpiAverageNote}
            />
          )}
          {hasOthers ? (
            <Metric
              label={fillTemplate(copy.kpiShareCategory, {
                category: view.category?.class ?? view.account.categoryId,
              })}
              value={formatAnnualisedRate(analytics.shareOfCategory[last]!)}
            />
          ) : null}
          {lastShare === null || lastShare === undefined ? null : (
            <Metric
              label={copy.kpiShareNetWorth}
              value={formatAnnualisedRate(lastShare)}
            />
          )}
        </dl>

        <Section
          heading={copy.balanceHeading}
          description={copy.balanceDescription}
        >
          <WmwAreaChart
            months={months}
            ariaLabel={copy.balanceAriaLabel}
            formatTick={(v) => formatGbp(v)}
            minValue={0}
            markers={marks}
            layers={[
              {
                key: 'area',
                fill: 'var(--foreground)',
                fillOpacity: 0.07,
                hi: analytics.balance,
                lo: months.map(() => 0),
              },
            ]}
            lines={[
              {
                key: 'balance',
                stroke: 'var(--foreground)',
                values: analytics.balance,
                step: true,
              },
            ]}
            rows={[
              {
                label: copy.seriesBalance,
                values: analytics.balance,
                format: (v) => formatGbp(v),
              },
              {
                label: copy.seriesChange,
                values: analytics.change,
                format: (v) => formatSignedGbp(v),
              },
            ]}
          />
        </Section>

        <div className="grid gap-x-8 gap-y-6 xl:grid-cols-3">
          <div className="min-w-0">
            <Section
              heading={copy.changeHeading}
              description={copy.changeDescription}
            >
              <WmwBarChart
                labels={analytics.recentChange.map((c) =>
                  formatCalendarMonth(c.month),
                )}
                ariaLabel={copy.changeAriaLabel}
                average={avg}
                series={[
                  {
                    key: 'up',
                    label: copy.movesIn,
                    fill: 'var(--wmw-gain)',
                    values: analytics.recentChange.map((c) =>
                      Math.max(c.value, 0),
                    ),
                  },
                  {
                    key: 'down',
                    label: copy.movesOut,
                    fill: 'var(--wmw-loss)',
                    values: analytics.recentChange.map((c) =>
                      Math.min(c.value, 0),
                    ),
                  },
                ]}
              />
            </Section>
          </div>
          <div className="min-w-0">
            <Section
              heading={copy.splitHeading}
              description={hasOthers ? copy.splitDescription : copy.splitAlone}
            >
              {hasOthers ? (
                <>
                  <Legend
                    items={[
                      {
                        label: view.account.accountName,
                        color: 'var(--foreground)',
                      },
                      { label: copy.seriesOthers, color: 'var(--wmw-muted)' },
                    ]}
                  />
                  <WmwAreaChart
                    months={months}
                    height={190}
                    ariaLabel={copy.splitAriaLabel}
                    formatTick={(v) => formatGbp(v)}
                    minValue={0}
                    layers={[
                      {
                        key: 'this',
                        fill: 'var(--foreground)',
                        hi: analytics.balance,
                        lo: months.map(() => 0),
                      },
                      {
                        key: 'others',
                        fill: 'var(--wmw-muted)',
                        fillOpacity: 0.5,
                        hi: analytics.balance.map(
                          (v, i) => v + analytics.others[i]!,
                        ),
                        lo: analytics.balance,
                      },
                    ]}
                    rows={[
                      {
                        label: view.account.accountName,
                        values: analytics.balance,
                        format: (v) => formatGbp(v),
                      },
                      {
                        label: copy.seriesOthers,
                        values: analytics.others,
                        format: (v) => formatGbp(v),
                      },
                    ]}
                  />
                </>
              ) : null}
            </Section>
          </div>
          <div className="min-w-0">
            <Section
              heading={copy.shareHeading}
              description={copy.shareDescription}
            >
              <WmwLineChart
                points={months.flatMap((m, i) =>
                  netWorthShares[i] === null || netWorthShares[i] === undefined
                    ? []
                    : [
                        {
                          label: formatCalendarMonth(m),
                          value: netWorthShares[i]!,
                        },
                      ],
                )}
                ariaLabel={copy.shareAriaLabel}
                formatValue={(v) => formatAnnualisedRate(v)}
                valueHeader={copy.shareHeading}
              />
            </Section>
          </div>
        </div>

        <Section
          heading={copy.movesHeading}
          description={copy.movesDescription}
        >
          {analytics.largestMoves.length === 0 ? (
            <p className="font-body text-xs text-[var(--wmw-muted)]">
              {copy.movesEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] font-body text-sm">
              {analytics.largestMoves.map((m) => (
                <li key={m.month} className="flex gap-3 py-1.5">
                  <span className="w-24 shrink-0 text-xs text-[var(--wmw-muted)]">
                    {formatCalendarMonth(m.month)}
                  </span>
                  <span className="min-w-0 flex-1">
                    {m.value >= 0 ? copy.movesIn : copy.movesOut}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${m.value >= 0 ? 'text-[var(--wmw-gain)]' : 'text-[var(--wmw-loss)]'}`}
                  >
                    {formatSignedGbp(m.value)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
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
        <div className="min-w-0 space-y-4">{body}</div>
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
