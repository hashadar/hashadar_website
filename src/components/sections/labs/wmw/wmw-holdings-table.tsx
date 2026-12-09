'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { wmw } from '@/data';
import { formatAnnualisedRate, formatGbp } from '@/lib/wmw/format';
import type {
  WmwDashboardAccountRow,
  WmwDashboardClassRow,
} from '@/lib/wmw/overview-view';
import { summarisePositionLegs } from '@/lib/wmw/positions';
import { momDeltaClassName } from '@/components/sections/labs/wmw/wmw-dense-table';
import { WmwPairSubline } from '@/components/sections/labs/wmw/wmw-pair-subline';
import { cn } from '@/lib/utils';

export type WmwHoldingsSortKey = 'name' | 'value' | 'pct' | 'mom';

type SortState = { key: WmwHoldingsSortKey; dir: 'asc' | 'desc' };

function accountHref(accountId: string): string {
  return `/labs/wmw/accounts/${encodeURIComponent(accountId)}`;
}

function pct(value: number | null): string {
  return value === null ? '—' : formatAnnualisedRate(value);
}

function mom(value: number | null): string {
  if (value === null) return '—';
  if (value === 0) return formatGbp(0);
  return `${value > 0 ? '+' : '−'}${formatGbp(Math.abs(value))}`;
}

function compareRows(
  a: WmwDashboardAccountRow,
  b: WmwDashboardAccountRow,
  sort: SortState,
): number {
  let delta = 0;
  if (sort.key === 'name') delta = a.accountName.localeCompare(b.accountName);
  else if (sort.key === 'value') delta = a.contribution - b.contribution;
  else if (sort.key === 'pct')
    delta = (a.pctOfNetWorth ?? 0) - (b.pctOfNetWorth ?? 0);
  else delta = (a.momDelta ?? 0) - (b.momDelta ?? 0);
  return sort.dir === 'asc' ? delta : -delta;
}

function SortHeader({
  sortKey,
  label,
  align,
  sort,
  onSort,
}: {
  sortKey: WmwHoldingsSortKey;
  label: string;
  align?: 'right';
  sort: SortState;
  onSort: (key: WmwHoldingsSortKey) => void;
}) {
  const active = sort.key === sortKey;
  return (
    <th
      scope="col"
      aria-sort={
        active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'
      }
      className={cn(
        'py-1.5 font-body text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--wmw-muted)]',
        align === 'right' ? 'pl-2 text-right' : 'pr-2 text-left',
      )}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'inline-flex items-center gap-1 uppercase tracking-[0.08em] hover:text-[var(--foreground)]',
          active && 'text-[var(--foreground)]',
        )}
      >
        {label}
        <span aria-hidden className="text-[0.6rem]">
          {active ? (sort.dir === 'asc' ? '▲' : '▼') : ''}
        </span>
      </button>
    </th>
  );
}

export type WmwHoldingsTableProps = {
  classRows: WmwDashboardClassRow[];
  accountRows: WmwDashboardAccountRow[];
  query: string;
  onQueryChange: (query: string) => void;
};

/**
 * One holdings table grouped by Class: collapsible groups, sortable columns,
 * in-memory search (replaces the separate By Class and By Account tables).
 */
export function WmwHoldingsTable({
  classRows,
  accountRows,
  query,
  onQueryChange,
}: WmwHoldingsTableProps) {
  const copy = wmw.overview;
  const [sort, setSort] = useState<SortState>({ key: 'value', dir: 'desc' });
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const groups = useMemo(() => {
    const byClass = new Map<string, WmwDashboardAccountRow[]>();
    for (const row of accountRows) {
      const list = byClass.get(row.class);
      if (list) list.push(row);
      else byClass.set(row.class, [row]);
    }
    const searching = query.trim().length > 0;
    return classRows
      .map((classRow) => ({
        classRow,
        rows: [...(byClass.get(classRow.class) ?? [])].sort((a, b) =>
          compareRows(a, b, sort),
        ),
      }))
      .filter((group) => !searching || group.rows.length > 0)
      .sort((a, b) => {
        if (sort.key === 'name') {
          const d = a.classRow.class.localeCompare(b.classRow.class);
          return sort.dir === 'asc' ? d : -d;
        }
        const d =
          sort.key === 'pct'
            ? (a.classRow.pctOfNetWorth ?? 0) - (b.classRow.pctOfNetWorth ?? 0)
            : sort.key === 'mom'
              ? (a.classRow.momDelta ?? 0) - (b.classRow.momDelta ?? 0)
              : a.classRow.contribution - b.classRow.contribution;
        return sort.dir === 'asc' ? d : -d;
      });
  }, [classRows, accountRows, sort, query]);

  function toggleSort(key: WmwHoldingsSortKey) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: key === 'name' ? 'asc' : 'desc' },
    );
  }

  function toggleGroup(className: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(className)) next.delete(className);
      else next.add(className);
      return next;
    });
  }

  const shown = accountRows.length;

  return (
    <section aria-labelledby="wmw-holdings-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3
          id="wmw-holdings-heading"
          className="font-body text-sm font-medium text-[var(--foreground)]"
        >
          {copy.holdingsHeading}
        </h3>
        <label className="flex min-w-[12rem] flex-col gap-0.5 font-body text-xs text-[var(--wmw-muted)]">
          {copy.accountSearchLabel}
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={copy.accountSearchPlaceholder}
            className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-sm text-[var(--foreground)]"
          />
        </label>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {shown} {copy.searchResultsLabel}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{copy.holdingsHeading}</caption>
          <thead className="border-b border-[var(--border)]">
            <tr>
              <SortHeader
                sortKey="name"
                label={copy.columnAccount}
                sort={sort}
                onSort={toggleSort}
              />
              <SortHeader
                sortKey="value"
                label={copy.columnContribution}
                align="right"
                sort={sort}
                onSort={toggleSort}
              />
              <SortHeader
                sortKey="pct"
                label={copy.columnPct}
                align="right"
                sort={sort}
                onSort={toggleSort}
              />
              <SortHeader
                sortKey="mom"
                label={copy.columnMom}
                align="right"
                sort={sort}
                onSort={toggleSort}
              />
            </tr>
          </thead>
          {groups.length === 0 ? (
            <tbody>
              <tr>
                <td
                  colSpan={4}
                  className="py-4 font-body text-sm text-[var(--wmw-muted)]"
                >
                  {query.trim()
                    ? copy.noSearchResultsLabel
                    : copy.netWorthEmptyLabel}
                </td>
              </tr>
            </tbody>
          ) : (
            groups.map(({ classRow, rows }) => {
              const isCollapsed = collapsed.has(classRow.class);
              return (
                <tbody key={classRow.class}>
                  <tr className="border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--foreground)_3%,transparent)]">
                    <th
                      scope="row"
                      className="py-1.5 pr-2 text-left font-medium"
                    >
                      <button
                        type="button"
                        aria-expanded={!isCollapsed}
                        aria-label={`${isCollapsed ? copy.expandClassLabel : copy.collapseClassLabel} ${classRow.class}`}
                        onClick={() => toggleGroup(classRow.class)}
                        className="inline-flex items-center gap-1.5 font-body text-sm text-[var(--foreground)]"
                      >
                        <span
                          aria-hidden
                          className="text-[0.6rem] text-[var(--wmw-muted)]"
                        >
                          {isCollapsed ? '▶' : '▼'}
                        </span>
                        {classRow.class}
                      </button>
                    </th>
                    <td className="py-1.5 pl-2 text-right font-mono whitespace-nowrap font-medium tabular-nums">
                      {formatGbp(classRow.contribution)}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-mono whitespace-nowrap tabular-nums">
                      {pct(classRow.pctOfNetWorth)}
                    </td>
                    <td
                      className={cn(
                        'py-1.5 pl-2 text-right font-mono whitespace-nowrap tabular-nums',
                        momDeltaClassName(classRow.momDelta),
                      )}
                    >
                      {mom(classRow.momDelta)}
                    </td>
                  </tr>
                  {isCollapsed
                    ? null
                    : rows.map((row) => (
                        <tr
                          key={row.accountId}
                          className="border-b border-[color-mix(in_oklab,var(--border)_70%,transparent)]"
                        >
                          <td className="py-1.5 pl-5 pr-2">
                            <Link
                              href={accountHref(row.accountId)}
                              className="underline-offset-2 hover:underline"
                            >
                              {row.accountName}
                            </Link>
                            {row.pairLegs.length > 0 ? (
                              <WmwPairSubline
                                {...summarisePositionLegs(row.pairLegs)}
                              />
                            ) : null}
                          </td>
                          <td className="py-1.5 pl-2 text-right font-mono whitespace-nowrap tabular-nums">
                            {formatGbp(row.contribution)}
                          </td>
                          <td className="py-1.5 pl-2 text-right font-mono whitespace-nowrap tabular-nums text-[var(--wmw-muted)]">
                            {pct(row.pctOfNetWorth)}
                          </td>
                          <td
                            className={cn(
                              'py-1.5 pl-2 text-right font-mono whitespace-nowrap tabular-nums',
                              momDeltaClassName(row.momDelta),
                            )}
                          >
                            {mom(row.momDelta)}
                          </td>
                        </tr>
                      ))}
                </tbody>
              );
            })
          )}
        </table>
      </div>
    </section>
  );
}
