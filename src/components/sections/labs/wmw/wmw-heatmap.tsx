import Link from 'next/link';
import { wmw } from '@/data';
import { formatCalendarMonth } from '@/lib/wmw/format';
import type { WmwHeatmap } from '@/lib/wmw/analysis';

function signedThousands(value: number): string {
  if (Math.abs(value) < 50) return '0';
  const k = Math.abs(value) / 1000;
  const text = k >= 100 ? k.toFixed(0) : k.toFixed(1);
  return `${value > 0 ? '+' : '−'}${text}k`;
}

function cellStyle(value: number, maxAbs: number) {
  if (value === 0 || maxAbs === 0) return undefined;
  const share = Math.min(40, (Math.abs(value) / maxAbs) * 40);
  const tone = value > 0 ? 'var(--wmw-gain)' : 'var(--wmw-loss)';
  return {
    background: `color-mix(in oklab, ${tone} ${share.toFixed(0)}%, transparent)`,
  };
}

/** Month-by-holding change grid. Green gains, red losses; deeper means bigger. */
export function WmwHeatmapTable({ data }: { data: WmwHeatmap }) {
  const copy = wmw.analysis;
  return (
    <div className="overflow-x-auto">
      <table
        aria-label={copy.heatmapAria}
        className="w-full min-w-[40rem] border-separate border-spacing-0.5 font-body text-xs tabular-nums"
      >
        <thead>
          <tr className="text-[var(--wmw-muted)]">
            <th
              scope="col"
              className="sticky left-0 bg-[var(--background)] py-1 pr-3 text-left font-medium"
            >
              {copy.tableHolding}
            </th>
            {data.months.map((month) => (
              <th
                key={month}
                scope="col"
                className="px-1 py-1 text-center font-medium"
              >
                {formatCalendarMonth(month)}
              </th>
            ))}
            <th
              scope="col"
              className="px-2 py-1 text-right font-medium text-[var(--foreground)]"
            >
              {copy.heatmapTotal}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row) => (
            <tr key={row.id}>
              <th
                scope="row"
                className="sticky left-0 max-w-[10rem] truncate bg-[var(--background)] py-1 pr-3 text-left text-sm font-normal"
              >
                <Link
                  href={`/labs/wmw/accounts/${encodeURIComponent(row.id)}`}
                  className="underline-offset-2 hover:underline"
                >
                  {row.name}
                </Link>
              </th>
              {row.cells.map((cell, i) => (
                <td
                  key={data.months[i]}
                  className="px-1 py-1.5 text-center text-[var(--foreground)]"
                  style={cellStyle(cell, data.maxAbs)}
                >
                  {signedThousands(cell)}
                </td>
              ))}
              <td className="px-2 py-1.5 text-right font-medium">
                {signedThousands(row.total)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-[var(--border)] font-medium">
            <th
              scope="row"
              className="sticky left-0 bg-[var(--background)] pt-2 pr-3 text-left text-sm"
            >
              {copy.heatmapNet}
            </th>
            {data.net.map((cell, i) => (
              <td
                key={data.months[i]}
                className="px-1 pt-2 text-center"
                style={cellStyle(cell, data.maxAbs)}
              >
                {signedThousands(cell)}
              </td>
            ))}
            <td className="px-2 pt-2 text-right">
              {signedThousands(data.netTotal)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
