/**
 * Holding selection: switch whole positions (a pair counts as one) in or out
 * of every Overview figure. Derived in memory; the Workbook is untouched.
 */

import { buildPairGroups } from '@/lib/wmw/positions';
import { WMW_INVESTABLE_CATEGORY_IDS, type WmwSnapshot } from '@/lib/wmw/types';

export type WmwHolding = {
  /** Primary Account ID of the position; stable across months. */
  id: string;
  name: string;
  class: string;
  categoryIds: string[];
  accountIds: string[];
};

export type WmwPreset =
  'all' | 'liquid' | 'exProperty' | 'exCrypto' | 'investable';

export const WMW_PRESETS: WmwPreset[] = [
  'all',
  'liquid',
  'exProperty',
  'exCrypto',
  'investable',
];

const PROPERTY_CATEGORIES = ['CAT_PROPERTY', 'CAT_MORTGAGE'];

const PRESET_KEEPS: Record<WmwPreset, (holding: WmwHolding) => boolean> = {
  all: () => true,
  liquid: (h) => h.categoryIds.every((id) => id === 'CAT_CASH'),
  exProperty: (h) =>
    !h.categoryIds.some((id) => PROPERTY_CATEGORIES.includes(id)),
  exCrypto: (h) => !h.categoryIds.includes('CAT_CRYPTO'),
  investable: (h) =>
    h.categoryIds.some((id) =>
      (WMW_INVESTABLE_CATEGORY_IDS as readonly string[]).includes(id),
    ),
};

/** One holding per position: a pair is a single holding. */
export function listHoldings(snapshot: WmwSnapshot): WmwHolding[] {
  const categories = new Map(snapshot.categories.map((c) => [c.categoryId, c]));
  const groups = buildPairGroups(snapshot);
  const paired = new Set<string>();
  const holdings: WmwHolding[] = [];

  for (const group of groups.values()) {
    for (const member of group.members) paired.add(member.account.accountId);
    holdings.push({
      id: group.primary.account.accountId,
      name: group.primary.account.accountName,
      class: group.primary.category.class,
      categoryIds: group.members.map((m) => m.account.categoryId),
      accountIds: group.members.map((m) => m.account.accountId),
    });
  }
  for (const account of snapshot.accounts) {
    if (paired.has(account.accountId)) continue;
    holdings.push({
      id: account.accountId,
      name: account.accountName,
      class: categories.get(account.categoryId)?.class ?? '',
      categoryIds: [account.categoryId],
      accountIds: [account.accountId],
    });
  }
  return holdings.sort((a, b) => a.name.localeCompare(b.name));
}

/** Holding IDs a preset leaves out. */
export function excludedForPreset(
  holdings: WmwHolding[],
  preset: WmwPreset,
): string[] {
  const keep = PRESET_KEEPS[preset];
  return holdings.filter((h) => !keep(h)).map((h) => h.id);
}

/** Preset that exactly matches the exclusions, if any. */
export function matchPreset(
  holdings: WmwHolding[],
  excluded: ReadonlySet<string>,
): WmwPreset | null {
  for (const preset of WMW_PRESETS) {
    const expected = excludedForPreset(holdings, preset);
    if (
      expected.length === excluded.size &&
      expected.every((id) => excluded.has(id))
    ) {
      return preset;
    }
  }
  return null;
}

/** Keep only holdings that exist; drop stale IDs (for example from a URL). */
export function sanitiseExclusions(
  holdings: WmwHolding[],
  ids: Iterable<string>,
): Set<string> {
  const known = new Set(holdings.map((h) => h.id));
  const result = new Set<string>();
  for (const id of ids) if (known.has(id)) result.add(id);
  return result;
}

/** Snapshot without the excluded holdings' Accounts, Balances and Cashflows. */
export function applyExclusions(
  snapshot: WmwSnapshot,
  excluded: ReadonlySet<string>,
): WmwSnapshot {
  if (excluded.size === 0) return snapshot;
  const hidden = new Set<string>();
  for (const holding of listHoldings(snapshot)) {
    if (excluded.has(holding.id)) {
      for (const id of holding.accountIds) hidden.add(id);
    }
  }
  return {
    ...snapshot,
    accounts: snapshot.accounts.filter((a) => !hidden.has(a.accountId)),
    balances: snapshot.balances.filter((b) => !hidden.has(b.accountId)),
    cashflows: snapshot.cashflows.filter((c) => !hidden.has(c.accountId)),
  };
}
