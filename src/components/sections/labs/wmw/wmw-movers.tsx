import Link from 'next/link';
import { wmw } from '@/data';
import { formatGbp } from '@/lib/wmw/format';
import type { WmwMover } from '@/lib/wmw/overview-view';
import { momDeltaClassName } from '@/components/sections/labs/wmw/wmw-dense-table';
import { cn } from '@/lib/utils';

function signed(amount: number): string {
  const formatted = formatGbp(Math.abs(amount));
  return amount > 0 ? `▲ +${formatted}` : `▼ −${formatted}`;
}

function MoverList({ label, movers }: { label: string; movers: WmwMover[] }) {
  if (movers.length === 0) return null;
  return (
    <div className="min-w-0 space-y-1">
      <p className="font-body text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--wmw-muted)]">
        {label}
      </p>
      <ul className="space-y-0.5">
        {movers.map((mover) => (
          <li
            key={mover.accountId}
            className="flex items-baseline justify-between gap-3 font-body text-sm"
          >
            <Link
              href={`/labs/wmw/accounts/${encodeURIComponent(mover.accountId)}`}
              className="min-w-0 truncate underline-offset-2 hover:underline"
            >
              {mover.accountName}
            </Link>
            <span
              className={cn(
                'shrink-0 font-mono tabular-nums',
                momDeltaClassName(mover.momDelta),
              )}
            >
              {signed(mover.momDelta)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WmwMovers({ up, down }: { up: WmwMover[]; down: WmwMover[] }) {
  const copy = wmw.overview;
  return (
    <section aria-labelledby="wmw-movers-heading" className="space-y-2">
      <h3
        id="wmw-movers-heading"
        className="font-body text-sm font-medium text-[var(--foreground)]"
      >
        {copy.moversHeading}
      </h3>
      {up.length === 0 && down.length === 0 ? (
        <p className="font-body text-sm text-[var(--wmw-muted)]">
          {copy.moversEmptyLabel}
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <MoverList label={copy.moversUpLabel} movers={up} />
          <MoverList label={copy.moversDownLabel} movers={down} />
        </div>
      )}
    </section>
  );
}
