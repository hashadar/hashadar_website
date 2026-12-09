'use client';

import Link from 'next/link';
import { wmw } from '@/data';
import {
  WmwChartTable,
  classColors,
  useChartWidth,
} from '@/components/sections/labs/wmw/wmw-chart-kit';
import { formatAnnualisedRate, formatGbp } from '@/lib/wmw/format';
import { squarify } from '@/lib/wmw/treemap';

export type WmwTreemapHolding = {
  id: string;
  name: string;
  value: number;
  /** Colour slot, stable per asset class. */
  colorIndex: number;
};

const HEIGHT = 260;

/** Tile area is net value; colour is asset class. */
export function WmwTreemap({ holdings }: { holdings: WmwTreemapHolding[] }) {
  const copy = wmw.charts.treemap;
  const [ref, width] = useChartWidth<HTMLDivElement>(560);
  const positive = holdings.filter((h) => h.value > 0);
  const total = positive.reduce((sum, h) => sum + h.value, 0);
  if (total <= 0) {
    return (
      <p className="font-body text-sm text-[var(--wmw-muted)]">{copy.empty}</p>
    );
  }
  const byId = new Map(positive.map((h) => [h.id, h]));
  const tiles = squarify(
    positive.map((h) => ({ id: h.id, value: h.value })),
    width,
    HEIGHT,
  );

  return (
    <div className="space-y-2">
      <div ref={ref} className="relative w-full" style={{ height: HEIGHT }}>
        <ul aria-label={copy.ariaLabel}>
          {tiles.map((tile) => {
            const holding = byId.get(tile.id)!;
            const color = classColors(holding.colorIndex);
            const roomy = tile.w > 96 && tile.h > 60;
            return (
              <li key={tile.id}>
                <Link
                  href={`/labs/wmw/accounts/${encodeURIComponent(holding.id)}`}
                  title={`${holding.name}: ${formatGbp(holding.value)}`}
                  className="absolute block overflow-hidden font-body hover:opacity-90"
                  style={{
                    left: tile.x + 1,
                    top: tile.y + 1,
                    width: Math.max(tile.w - 2, 0),
                    height: Math.max(tile.h - 2, 0),
                    background: color.fill,
                    color: color.on,
                    padding: roomy ? 10 : 5,
                  }}
                >
                  <span
                    className="block font-medium leading-tight"
                    style={{ fontSize: roomy ? 13 : 11 }}
                  >
                    {holding.name}
                  </span>
                  {roomy ? (
                    <>
                      <span className="mt-0.5 block font-mono text-sm tabular-nums">
                        {formatGbp(holding.value)}
                      </span>
                      <span className="block text-xs tabular-nums">
                        {formatAnnualisedRate(holding.value / total)}{' '}
                        {copy.ofTotal}
                      </span>
                    </>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <WmwChartTable
        toggleLabel={wmw.charts.tableToggleLabel}
        headers={[copy.tableHolding, copy.tableValue, copy.tableShare]}
        rows={positive.map((h) => [
          h.name,
          formatGbp(h.value),
          formatAnnualisedRate(h.value / total),
        ])}
      />
    </div>
  );
}
