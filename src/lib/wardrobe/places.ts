import { COMPARTMENT_KINDS, type CompartmentKind, type Place, type PlaceKind } from './types';

export function isCompartment(kind: PlaceKind): kind is CompartmentKind {
  return (COMPARTMENT_KINDS as readonly string[]).includes(kind);
}

export function childPlaces(places: Place[], parentId: string | null): Place[] {
  return places
    .filter((place) => place.parentId === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

/** Depth-first, in display order. Places whose parent is missing are dropped. */
export function orderedPlaces(places: Place[]): Array<{ place: Place; depth: number }> {
  const out: Array<{ place: Place; depth: number }> = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    for (const place of childPlaces(places, parentId)) {
      if (seen.has(place.id)) continue;
      seen.add(place.id);
      out.push({ place, depth });
      walk(place.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

/** "Bedroom › Left wardrobe › Shelf 2"; empty when the Item has no Place. */
export function placePath(places: Place[], id: string | null): string {
  const byId = new Map(places.map((place) => [place.id, place]));
  const names: string[] = [];
  const seen = new Set<string>();
  let current = id ? byId.get(id) : undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.join(' › ');
}

/** The Place and everything inside it. */
export function placeAndDescendants(places: Place[], id: string): Set<string> {
  const ids = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const place of places) {
      if (place.parentId && ids.has(place.parentId) && !ids.has(place.id)) {
        ids.add(place.id);
        grew = true;
      }
    }
  }
  return ids;
}

export function nextSortOrder(places: Place[], parentId: string | null): number {
  return childPlaces(places, parentId).reduce((max, p) => Math.max(max, p.sortOrder + 1), 0);
}

/** Sort-order changes that move a Place one step among its siblings. */
export function moveAmongSiblings(
  places: Place[],
  id: string,
  step: -1 | 1,
): Array<{ id: string; sortOrder: number }> {
  const target = places.find((place) => place.id === id);
  if (!target) return [];
  const siblings = childPlaces(places, target.parentId);
  const from = siblings.findIndex((place) => place.id === id);
  const to = from + step;
  if (to < 0 || to >= siblings.length) return [];
  const reordered = [...siblings];
  [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
  return reordered
    .map((place, sortOrder) => ({ id: place.id, sortOrder, was: place.sortOrder }))
    .filter((change) => change.was !== change.sortOrder)
    .map(({ id: changedId, sortOrder }) => ({ id: changedId, sortOrder }));
}
