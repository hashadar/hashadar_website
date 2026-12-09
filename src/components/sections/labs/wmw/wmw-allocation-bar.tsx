import { formatAnnualisedRate, formatGbp } from '@/lib/wmw/format';

export type WmwAllocationSlice = { label: string; value: number };

const TINTS = [100, 78, 58, 42, 30, 20, 14];

function tint(index: number): string {
  const pct = TINTS[Math.min(index, TINTS.length - 1)]!;
  return `color-mix(in oklab, var(--primary) ${pct}%, var(--background))`;
}

/**
 * One horizontal bar for Class shares of assets (positive Class totals only).
 * Replaces the separate Class mix chart.
 */
export function WmwAllocationBar({
  slices,
  ariaLabel,
}: {
  slices: WmwAllocationSlice[];
  ariaLabel: string;
}) {
  const positive = slices
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = positive.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) return null;

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--muted)]"
      >
        {positive.map((slice, index) => (
          <div
            key={slice.label}
            style={{
              width: `${(slice.value / total) * 100}%`,
              background: tint(index),
            }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 font-body text-xs text-[var(--wmw-muted)]">
        {positive.map((slice, index) => (
          <li key={slice.label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: tint(index) }}
            />
            <span className="text-[var(--foreground)]">{slice.label}</span>
            <span className="font-mono tabular-nums">
              {formatAnnualisedRate(slice.value / total)}
            </span>
            <span className="sr-only">{formatGbp(slice.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
