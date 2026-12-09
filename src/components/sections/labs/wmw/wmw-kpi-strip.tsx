import { formatAnnualisedRate, formatGbp } from '@/lib/wmw/format';
import type { WmwKpiMetric, WmwOverviewKpis } from '@/lib/wmw/overview-view';
import { cn } from '@/lib/utils';

export type WmwKpiStripLabels = {
  cashSavings: string;
  generalInvestments: string;
  retirement: string;
  property: string;
};

function formatSignedGbp(amount: number): string {
  const formatted = formatGbp(Math.abs(amount));
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `−${formatted}`;
  return formatted;
}

function formatSignedRate(rate: number): string {
  const formatted = formatAnnualisedRate(Math.abs(rate));
  if (rate > 0) return `+${formatted}`;
  if (rate < 0) return `−${formatted}`;
  return formatted;
}

function MomLine({ metric }: { metric: WmwKpiMetric }) {
  if (metric.momDelta === null) {
    return (
      <p className="mt-1 font-mono text-sm tabular-nums text-[var(--wmw-muted)]">
        —
      </p>
    );
  }

  const up = metric.momDelta > 0;
  const flat = metric.momDelta === 0;
  const colour = flat
    ? 'text-[var(--wmw-muted)]'
    : up
      ? 'text-[var(--wmw-gain)]'
      : 'text-[var(--wmw-loss)]';

  return (
    <p
      className={cn(
        'mt-1 flex flex-wrap gap-x-2.5 font-mono text-sm tabular-nums sm:text-[0.95rem]',
        colour,
      )}
    >
      <span>{formatSignedGbp(metric.momDelta)}</span>
      <span>
        {metric.momPct === null ? '—' : formatSignedRate(metric.momPct)}
      </span>
      <span className="sr-only">
        {flat ? 'unchanged' : up ? 'up' : 'down'} versus prior month
      </span>
    </p>
  );
}

function KpiCell({ label, metric }: { label: string; metric: WmwKpiMetric }) {
  return (
    <div className="min-w-0">
      <dt className="font-body text-xs font-medium tracking-[0.04em] text-[var(--wmw-muted)] sm:text-sm">
        {label}
      </dt>
      <dd className="mt-1 font-mono text-xl font-medium tabular-nums tracking-tight text-[var(--foreground)] sm:text-2xl">
        {formatGbp(metric.total)}
      </dd>
      <dd>
        <MomLine metric={metric} />
      </dd>
    </div>
  );
}

export function WmwKpiStrip({
  kpis,
  labels,
  className,
}: {
  kpis: WmwOverviewKpis;
  labels: WmwKpiStripLabels;
  className?: string;
}) {
  const cells = [
    { label: labels.cashSavings, metric: kpis.cashSavings },
    { label: labels.generalInvestments, metric: kpis.generalInvestments },
    { label: labels.retirement, metric: kpis.retirement },
    ...(kpis.property
      ? [{ label: labels.property, metric: kpis.property }]
      : []),
  ];
  return (
    <dl
      className={cn(
        'grid grid-cols-2 gap-x-5 gap-y-4 border-y border-[var(--border)] py-4',
        cells.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
        className,
      )}
    >
      {cells.map((cell) => (
        <KpiCell key={cell.label} label={cell.label} metric={cell.metric} />
      ))}
    </dl>
  );
}
