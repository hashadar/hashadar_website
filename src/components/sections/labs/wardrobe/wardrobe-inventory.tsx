'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, Text } from '@/components/ui';
import { filterItems, NO_FILTERS, type ItemFilters } from '@/lib/wardrobe/filters';
import { placePath } from '@/lib/wardrobe/places';
import { CATEGORIES, ITEM_STATUSES, type Item, type NewItem } from '@/lib/wardrobe/types';
import { PlaceSelect } from './place-select';
import { WardrobeImage } from './wardrobe-image';
import { useWardrobe } from './wardrobe-provider';
import { capitalise, chip, errorMessage, field, quietButton } from './wardrobe-ui';

export const STATUS_LABELS = {
  stored: 'In place',
  wash: 'In the wash',
  lent: 'Lent out',
  packed: 'Packed',
} as const;

export function WardrobeInventory() {
  const { items, places, store, refresh } = useWardrobe();
  const [filters, setFilters] = useState<ItemFilters>(NO_FILTERS);
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (patch: Partial<ItemFilters>) => setFilters((current) => ({ ...current, ...patch }));
  const shown = filterItems(items, places, filters);
  const toReview = items.filter((item) => item.needsReview).length;
  // Act only on what is both ticked and visible.
  const chosen = shown.filter((item) => selected?.has(item.id));

  async function applyToSelected(patch: NewItem) {
    setBusy(true);
    setError(null);
    try {
      for (const item of chosen) await store.updateItem(item.id, patch);
      setSelected(null);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (items.length === 0) {
    return (
      <div className="max-w-md space-y-4">
        <Text variant="muted" size="sm">
          Nothing here yet. Set up your cupboards and shelves, then photograph one shelf at a time.
        </Text>
        <div className="flex gap-3">
          <Button href="/labs/wardrobe/places" variant="outline" size="xs">
            Set up storage
          </Button>
          <Button href="/labs/wardrobe/add" size="xs">
            Add items
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <input
          type="search"
          aria-label="Search"
          placeholder="Search name, brand, colour or place"
          className={field}
          value={filters.query}
          onChange={(e) => set({ query: e.target.value })}
        />
        <PlaceSelect
          aria-label="Place"
          places={places}
          value={filters.placeId === 'none' ? '' : filters.placeId}
          emptyLabel="Not filed yet"
          extra={[{ value: 'all', label: 'Everywhere' }]}
          onChange={(value) => set({ placeId: value || 'none' })}
        />
        <select
          aria-label="Status"
          className={field}
          value={filters.status}
          onChange={(e) => set({ status: e.target.value as ItemFilters['status'] })}
        >
          <option value="all">Any status</option>
          {ITEM_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', ...CATEGORIES] as const).map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={filters.category === category}
            className={chip(filters.category === category)}
            onClick={() => set({ category })}
          >
            {capitalise(category)}
          </button>
        ))}
        {toReview > 0 ? (
          <button
            type="button"
            aria-pressed={filters.needsReview}
            className={chip(filters.needsReview)}
            onClick={() => set({ needsReview: !filters.needsReview })}
          >
            To check ({toReview})
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Text variant="muted" size="xs">
          {shown.length} of {items.length} items
        </Text>
        <button type="button" className={quietButton} onClick={() => setSelected(selected ? null : new Set())}>
          {selected ? 'Cancel selection' : 'Select'}
        </button>
      </div>

      {selected ? (
        <div className="sticky top-16 z-20 flex flex-wrap items-center gap-3 border-y border-[var(--border)] bg-[var(--background)] py-3">
          <Text variant="muted" size="xs">
            {chosen.length} selected
          </Text>
          <div className="min-w-40 flex-1">
            <PlaceSelect
              aria-label="Move selected to"
              places={places}
              value="pick"
              emptyLabel="No place"
              extra={[{ value: 'pick', label: 'Move to…' }]}
              onChange={(value) => {
                if (chosen.length && !busy) void applyToSelected({ placeId: value || null });
              }}
            />
          </div>
          <select
            aria-label="Mark selected as"
            className={`${field} !w-auto`}
            value=""
            disabled={!chosen.length || busy}
            onChange={(e) => void applyToSelected({ status: e.target.value as Item['status'] })}
          >
            <option value="">Mark as…</option>
            {ITEM_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="font-body text-sm text-[var(--wmw-loss)]">
          {error}
        </p>
      ) : null}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((item) => {
          const body = (
            <>
              <WardrobeImage imageKey={item.coverKey} alt="" />
              <span className="mt-2 block font-body text-sm text-[var(--foreground)]">{item.name}</span>
              <span className="block font-body text-xs text-[var(--mono-500)]">
                {placePath(places, item.placeId) || 'Not filed yet'}
                {item.status !== 'stored' ? ` · ${STATUS_LABELS[item.status]}` : ''}
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {selected ? (
                <button
                  type="button"
                  aria-pressed={selected.has(item.id)}
                  className={`block w-full text-left ${selected.has(item.id) ? 'outline-2 outline-[var(--primary)] outline-solid' : ''}`}
                  onClick={() => toggle(item.id)}
                >
                  {body}
                </button>
              ) : (
                <Link href={`/labs/wardrobe/items/${item.id}`} className="block">
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
