'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useOptionalWmwData } from '@/components/sections/labs/wmw/wmw-provider';
import { wmw } from '@/data';
import { partitionAccountsByActivity } from '@/lib/wmw/account-activity';
import { getDefaultWmw } from '@/lib/wmw-default';
import { cn } from '@/lib/utils';

export type WmwNavAccount = {
  accountId: string;
  accountName: string;
};

type WmwNavGroups = {
  active: WmwNavAccount[];
  inactive: WmwNavAccount[];
};

function accountHref(accountId: string): string {
  return `/labs/wmw/accounts/${encodeURIComponent(accountId)}`;
}

function isOverviewPath(pathname: string): boolean {
  return pathname === '/labs/wmw';
}

function isAccountPath(pathname: string, accountId: string): boolean {
  return pathname === accountHref(accountId);
}

function linkClass(active: boolean, compact = false): string {
  return cn(
    'block truncate rounded-md font-body transition-colors',
    compact ? 'px-2.5 py-1 text-xs' : 'px-2.5 py-1.5 text-sm',
    active
      ? 'bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] font-medium text-[var(--wmw-accent)] ring-1 ring-[color-mix(in_oklab,var(--primary)_25%,transparent)]'
      : 'text-[var(--wmw-muted)] hover:bg-[color-mix(in_oklab,var(--primary)_6%,transparent)] hover:text-[var(--foreground)]',
  );
}

function matches(account: WmwNavAccount, query: string): boolean {
  if (!query) return true;
  return (
    account.accountName.toLowerCase().includes(query) ||
    account.accountId.toLowerCase().includes(query)
  );
}

export type WmwNavProps = {
  /** Injectable groups for Vitest; defaults to the shared Snapshot. */
  accounts?: WmwNavGroups | null;
};

function useNavGroups(accountsProp: WmwNavProps['accounts']) {
  const shared = useOptionalWmwData();
  const [fetched, setFetched] = useState<WmwNavGroups | null>(null);

  // Standalone fallback (no provider, no injected groups): read once.
  useEffect(() => {
    if (accountsProp !== undefined || shared) return;
    let cancelled = false;
    void (async () => {
      try {
        const client = await getDefaultWmw();
        const snapshot = await client.getSnapshot();
        if (cancelled) return;
        setFetched(
          snapshot
            ? partitionAccountsByActivity(snapshot)
            : { active: [], inactive: [] },
        );
      } catch {
        if (!cancelled) setFetched({ active: [], inactive: [] });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountsProp, shared]);

  return useMemo<WmwNavGroups | null>(() => {
    if (accountsProp !== undefined) {
      return accountsProp ?? { active: [], inactive: [] };
    }
    if (shared) {
      if (shared.status === 'loading') return null;
      return shared.snapshot
        ? partitionAccountsByActivity(shared.snapshot)
        : { active: [], inactive: [] };
    }
    return fetched;
  }, [accountsProp, shared, fetched]);
}

export function WmwNav({ accounts: accountsProp }: WmwNavProps = {}) {
  const pathname = usePathname() || '/labs/wmw';
  const { nav } = wmw.shell;
  const groups = useNavGroups(accountsProp);
  const [query, setQuery] = useState('');
  const [inactiveOpen, setInactiveOpen] = useState(false);
  // The sheet is open only for the path it was opened on, so navigating closes it.
  const [mobileOpenFor, setMobileOpenFor] = useState<string | null>(null);
  const mobileOpen = mobileOpenFor === pathname;

  const needle = query.trim().toLowerCase();
  const active = (groups?.active ?? []).filter((a) => matches(a, needle));
  const inactive = (groups?.inactive ?? []).filter((a) => matches(a, needle));
  const totalAccounts =
    (groups?.active.length ?? 0) + (groups?.inactive.length ?? 0);
  const showInactive = inactiveOpen || needle.length > 0;

  function renderAccountList(accounts: WmwNavAccount[]) {
    return (
      <ul className="max-h-[min(16rem,40vh)] space-y-0.5 overflow-y-auto">
        {accounts.map((account) => {
          const activeLink = isAccountPath(pathname, account.accountId);
          return (
            <li key={account.accountId}>
              <Link
                href={accountHref(account.accountId)}
                aria-current={activeLink ? 'page' : undefined}
                title={account.accountName}
                className={linkClass(activeLink, true)}
              >
                {account.accountName}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  const search =
    totalAccounts > 6 ? (
      <label className="mb-3 block font-body text-xs text-[var(--wmw-muted)]">
        <span className="sr-only">{nav.searchLabel}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={nav.searchPlaceholder}
          aria-label={nav.searchLabel}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-sm text-[var(--foreground)]"
        />
      </label>
    ) : null;

  const lists = (
    <>
      <div className="mt-4">
        <p className="mb-1 px-2.5 font-body text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--wmw-muted)]">
          {nav.accountsGroupLabel}
        </p>
        {groups === null ? (
          <p className="px-2.5 font-body text-xs text-[var(--wmw-muted)]">
            {wmw.overview.loadingLabel}
          </p>
        ) : active.length === 0 ? (
          <p className="px-2.5 font-body text-xs text-[var(--wmw-muted)]">
            {needle ? nav.noMatchLabel : nav.accountsEmptyLabel}
          </p>
        ) : (
          renderAccountList(active)
        )}
      </div>

      {groups !== null && (groups.inactive.length > 0 || !needle) ? (
        <div className="mt-4">
          {groups.inactive.length === 0 ? null : (
            <>
              <button
                type="button"
                aria-expanded={showInactive}
                onClick={() => setInactiveOpen((open) => !open)}
                className="mb-1 flex w-full items-center gap-1.5 px-2.5 text-left font-body text-[0.7rem] font-medium uppercase tracking-[0.08em] text-[var(--wmw-muted)] hover:text-[var(--foreground)]"
              >
                <span aria-hidden className="text-[0.55rem]">
                  {showInactive ? '▼' : '▶'}
                </span>
                {nav.inactiveAccountsGroupLabel} ({groups.inactive.length})
              </button>
              {showInactive ? renderAccountList(inactive) : null}
            </>
          )}
        </div>
      ) : null}
    </>
  );

  const topItems = (
    <ul className="space-y-0.5">
      {nav.items.map((item) => {
        const activeItem =
          item.href === '/labs/wmw'
            ? isOverviewPath(pathname)
            : pathname === item.href;
        return (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={activeItem ? 'page' : undefined}
              className={linkClass(activeItem)}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className="md:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="wmw-mobile-nav"
          onClick={() => setMobileOpenFor(mobileOpen ? null : pathname)}
          className="flex w-full items-center justify-between rounded-md border border-[var(--border)] px-3 py-2 font-body text-sm text-[var(--foreground)]"
        >
          <span>{nav.mobileLabel}</span>
          <span aria-hidden className="text-xs text-[var(--wmw-muted)]">
            {mobileOpen ? '▲' : '▼'}
          </span>
        </button>
        {mobileOpen ? (
          <div
            id="wmw-mobile-nav"
            className="mt-2 rounded-md border border-[var(--border)] p-3"
          >
            {search}
            {topItems}
            {lists}
          </div>
        ) : null}
      </div>

      <nav aria-label={nav.ariaLabel} className="hidden md:block">
        {search}
        {topItems}
        {lists}
      </nav>
    </>
  );
}
