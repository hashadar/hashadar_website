import Link from 'next/link';
import { wmw } from '@/data';
import { formatAnnualisedRate, formatGbp } from '@/lib/wmw/format';
import type { WmwHoldingSeries } from '@/lib/wmw/analysis';

function sparkPath(values: number[]): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = values.length === 1 ? 120 : (i / (values.length - 1)) * 240;
      const y = 46 - ((v - min) / span) * 40;
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');
}

function Spark({
  series,
  total,
}: {
  series: WmwHoldingSeries;
  total?: boolean;
}) {
  const copy = wmw.analysis;
  const change = series.change12m;
  const name = total ? copy.totalName : series.name;
  return (
    <li className="min-w-0 space-y-1 border-t border-[var(--border)] pt-2">
      <div className="flex items-baseline justify-between gap-2 font-body text-sm">
        {total ? (
          <span className="truncate font-medium">{name}</span>
        ) : (
          <Link
            href={`/labs/wmw/accounts/${encodeURIComponent(series.id)}`}
            className="truncate underline-offset-2 hover:underline"
          >
            {name}
          </Link>
        )}
        {change === null ? null : (
          <span
            className="shrink-0 font-mono text-xs tabular-nums"
            style={{
              color: change >= 0 ? 'var(--wmw-gain)' : 'var(--wmw-loss)',
            }}
          >
            {change >= 0 ? '+' : '−'}
            {formatAnnualisedRate(Math.abs(change))}{' '}
            {copy.multiplesChangeSuffix}
          </span>
        )}
      </div>
      <p className="font-mono text-lg tabular-nums">
        {formatGbp(series.latest)}
      </p>
      <svg
        viewBox="0 0 240 52"
        preserveAspectRatio="none"
        className="h-12 w-full"
        role="img"
        aria-label={`${name}: ${formatGbp(series.latest)}`}
      >
        <path
          d={sparkPath(series.values)}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={2}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </li>
  );
}

/** One sparkline per holding; each has its own scale so shape is comparable. */
export function WmwSmallMultiples({
  holdings,
  total,
}: {
  holdings: WmwHoldingSeries[];
  total: WmwHoldingSeries | null;
}) {
  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {total ? <Spark series={total} total /> : null}
      {holdings.map((series) => (
        <Spark key={series.id} series={series} />
      ))}
    </ul>
  );
}
