'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Rendered width of an element, so SVG text stays a readable size on phones. */
export function useChartWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0);
      if (next >= 200) setWidth(next);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const CLASS_SLOTS = 5;

/** Fill and the text colour that sits on it, for the nth asset class. */
export function classColors(index: number): { fill: string; on: string } {
  const slot = (index % CLASS_SLOTS) + 1;
  return {
    fill: `var(--wmw-class-${slot})`,
    on: `var(--wmw-on-class-${slot})`,
  };
}

export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? ''),
  );
}

/** Data table behind a chart, for screen readers and anyone who prefers numbers. */
export function WmwChartTable({
  toggleLabel,
  headers,
  rows,
}: {
  toggleLabel: string;
  headers: string[];
  rows: Array<Array<ReactNode>>;
}) {
  return (
    <details className="font-body text-xs text-[var(--wmw-muted)]">
      <summary className="w-fit cursor-pointer underline-offset-2 hover:underline">
        {toggleLabel}
      </summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full border-collapse text-left tabular-nums">
          <thead>
            <tr>
              {headers.map((header, i) => (
                <th
                  key={header}
                  scope="col"
                  className={`border-b border-[var(--border)] py-1 pr-3 font-medium ${i > 0 ? 'text-right' : ''}`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-[var(--foreground)]">
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td
                    key={c}
                    className={`border-b border-[var(--border)] py-1 pr-3 ${c > 0 ? 'text-right font-mono' : ''}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
