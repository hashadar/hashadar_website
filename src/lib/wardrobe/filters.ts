import { placeAndDescendants, placePath } from './places';
import type { Category, Item, ItemStatus, Place } from './types';

export type ItemFilters = {
  query: string;
  category: Category | 'all';
  status: ItemStatus | 'all';
  /** A Place id (includes everything inside it), "none" for unfiled, or "all". */
  placeId: string;
  needsReview: boolean;
};

export const NO_FILTERS: ItemFilters = {
  query: '',
  category: 'all',
  status: 'all',
  placeId: 'all',
  needsReview: false,
};

/** Every word of the query must appear somewhere in the Item or its Place path. */
export function filterItems(items: Item[], places: Place[], filters: ItemFilters): Item[] {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  const within =
    filters.placeId === 'all' || filters.placeId === 'none'
      ? null
      : placeAndDescendants(places, filters.placeId);
  return items
    .filter((item) => {
      if (filters.category !== 'all' && item.category !== filters.category) return false;
      if (filters.status !== 'all' && item.status !== filters.status) return false;
      if (filters.needsReview && !item.needsReview) return false;
      if (filters.placeId === 'none' && item.placeId) return false;
      if (within && (!item.placeId || !within.has(item.placeId))) return false;
      if (words.length === 0) return true;
      const text = [
        item.name,
        item.brand,
        item.pattern,
        item.size,
        item.notes,
        item.category,
        ...item.colours,
        placePath(places, item.placeId),
      ]
        .join(' ')
        .toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
