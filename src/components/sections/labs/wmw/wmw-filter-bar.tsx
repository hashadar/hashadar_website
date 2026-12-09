'use client';

import { wmw } from '@/data';
import {
  classColors,
  fillTemplate,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { WMW_PRESETS, type WmwPreset } from '@/lib/wmw/selection';
import { cn } from '@/lib/utils';

export type WmwFilterHolding = {
  id: string;
  name: string;
  /** Pre-formatted value in the selected month, or empty. */
  valueLabel: string;
  colorIndex: number;
};

export type WmwFilterBarProps = {
  holdings: WmwFilterHolding[];
  excluded: ReadonlySet<string>;
  activePreset: WmwPreset | null;
  onToggle: (id: string) => void;
  onPreset: (preset: WmwPreset) => void;
};

/** Switch holdings in or out; every figure on the page follows the selection. */
export function WmwFilterBar({
  holdings,
  excluded,
  activePreset,
  onToggle,
  onPreset,
}: WmwFilterBarProps) {
  const copy = wmw.charts.filter;
  const shown = holdings.length - excluded.size;
  return (
    <section aria-labelledby="wmw-filter-heading" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h3
          id="wmw-filter-heading"
          className="font-body text-sm font-medium text-[var(--foreground)]"
        >
          {copy.heading}
        </h3>
        <div
          role="group"
          aria-label={copy.presetsAriaLabel}
          className="flex flex-wrap gap-1.5"
        >
          {WMW_PRESETS.map((preset) => {
            const active = activePreset === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => onPreset(preset)}
                className={cn(
                  'border px-2.5 py-1 font-body text-xs transition-colors',
                  active
                    ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                    : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                )}
              >
                {copy.presets[preset]}
              </button>
            );
          })}
        </div>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {holdings.map((holding) => {
          const included = !excluded.has(holding.id);
          const onlyOne = included && shown === 1;
          return (
            <li key={holding.id}>
              <button
                type="button"
                aria-pressed={included}
                disabled={onlyOne}
                title={onlyOne ? copy.keepOneNote : undefined}
                aria-label={fillTemplate(copy.toggleAriaLabel, {
                  name: holding.name,
                })}
                onClick={() => onToggle(holding.id)}
                className={cn(
                  'flex items-center gap-2 border px-2.5 py-1.5 font-body text-xs transition-colors disabled:cursor-not-allowed',
                  included
                    ? 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]'
                    : 'border-dashed border-[var(--border)] text-[var(--wmw-muted)] hover:bg-[var(--muted)]',
                )}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 shrink-0"
                  style={{
                    background: included
                      ? classColors(holding.colorIndex).fill
                      : 'transparent',
                    outline: included ? 'none' : '1px solid var(--wmw-muted)',
                  }}
                />
                <span className={included ? '' : 'line-through'}>
                  {holding.name}
                </span>
                {holding.valueLabel ? (
                  <span className="font-mono tabular-nums">
                    {holding.valueLabel}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p
        className="font-body text-xs text-[var(--wmw-muted)]"
        aria-live="polite"
      >
        {fillTemplate(copy.summary, { shown, total: holdings.length })}
      </p>
    </section>
  );
}
