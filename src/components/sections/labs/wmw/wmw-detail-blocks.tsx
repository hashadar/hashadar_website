import type { ReactNode } from 'react';

export function Metric({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: 'gain' | 'loss';
}) {
  const toneClass =
    tone === 'gain'
      ? 'text-[var(--wmw-gain)]'
      : tone === 'loss'
        ? 'text-[var(--wmw-loss)]'
        : 'text-[var(--foreground)]';
  return (
    <div className="min-w-0 border-t border-[var(--border)] pt-2">
      <dt className="font-body text-xs text-[var(--wmw-muted)]">{label}</dt>
      <dd
        className={`mt-0.5 font-mono text-lg tabular-nums sm:text-xl ${toneClass}`}
      >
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

export function Section({
  heading,
  description,
  children,
}: {
  heading: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-2 border-t border-[var(--border)] pt-3">
      <h3 className="font-body text-sm font-medium text-[var(--foreground)]">
        {heading}
      </h3>
      {description ? (
        <p className="font-body text-xs text-[var(--wmw-muted)]">
          {description}
        </p>
      ) : null}
      {children}
    </section>
  );
}

export function Legend({
  items,
}: {
  items: Array<{ label: string; color: string; kind?: 'box' | 'line' }>;
}) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 font-body text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={item.kind === 'line' ? 'h-0.5 w-4' : 'h-2.5 w-2.5'}
            style={{ background: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
