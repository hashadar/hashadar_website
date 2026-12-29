'use client';

import { useState } from 'react';
import { Button, Text } from '@/components/ui';
import { isCompartment, moveAmongSiblings, nextSortOrder, orderedPlaces } from '@/lib/wardrobe/places';
import { COMPARTMENT_KINDS, type Place, type PlaceKind } from '@/lib/wardrobe/types';
import { useWardrobe } from './wardrobe-provider';
import { capitalise, errorMessage, field, quietButton } from './wardrobe-ui';

export function WardrobePlaces() {
  const { store, places, items, refresh } = useWardrobe();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      await refresh();
      setBusy(false);
    }
  }

  const add = (parentId: string | null, kind: PlaceKind, name: string) =>
    run(() => store.createPlace({ name, kind, parentId, sortOrder: nextSortOrder(places, parentId) }));

  const inUse = (place: Place) =>
    places.some((p) => p.parentId === place.id) || items.some((i) => i.placeId === place.id);

  return (
    <div className="max-w-2xl space-y-5">
      <Text variant="muted" size="xs">
        Rooms hold cupboards and drawer units. Those hold shelves, drawers and rails.
      </Text>
      {error ? (
        <p role="alert" className="font-body text-sm text-[var(--wmw-loss)]">
          {error}
        </p>
      ) : null}
      <ul className="border-t border-[var(--border)]">
        {orderedPlaces(places).map(({ place, depth }) => (
          <li
            key={place.id}
            className="space-y-2 border-b border-[var(--border)] py-3"
            style={{ paddingLeft: `${depth * 1.25}rem` }}
          >
            <div className="flex items-center gap-2">
              <input
                aria-label={`Name of ${place.name}`}
                className={`${field} min-w-0 flex-1`}
                defaultValue={place.name}
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (name && name !== place.name) void run(() => store.updatePlace(place.id, { name }));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
              />
              <span className="w-12 font-body text-xs text-[var(--mono-500)]">{capitalise(place.kind)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {([-1, 1] as const).map((step) => (
                <button
                  key={step}
                  type="button"
                  className={quietButton}
                  disabled={busy || moveAmongSiblings(places, place.id, step).length === 0}
                  aria-label={`Move ${place.name} ${step < 0 ? 'up' : 'down'}`}
                  onClick={() =>
                    void run(async () => {
                      for (const change of moveAmongSiblings(places, place.id, step)) {
                        await store.updatePlace(change.id, { sortOrder: change.sortOrder });
                      }
                    })
                  }
                >
                  {step < 0 ? 'Up' : 'Down'}
                </button>
              ))}
              {place.kind === 'room' ? (
                <button type="button" className={quietButton} disabled={busy} onClick={() => void add(place.id, 'unit', 'New cupboard')}>
                  Add cupboard or unit
                </button>
              ) : null}
              {!isCompartment(place.kind) && place.kind !== 'room'
                ? COMPARTMENT_KINDS.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className={quietButton}
                      disabled={busy}
                      onClick={() => {
                        const count = places.filter((p) => p.parentId === place.id && p.kind === kind).length;
                        void add(place.id, kind, `${capitalise(kind)} ${count + 1}`);
                      }}
                    >
                      + {kind}
                    </button>
                  ))
                : null}
              {!inUse(place) ? (
                <button
                  type="button"
                  className={`${quietButton} ml-auto !text-[var(--wmw-loss)]`}
                  disabled={busy}
                  aria-label={`Remove ${place.name}`}
                  onClick={() => void run(() => store.deletePlace(place.id))}
                >
                  Remove
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <Button size="xs" variant="outline" disabled={busy} onClick={() => void add(null, 'room', places.length ? 'New room' : 'Bedroom')}>
        Add a room
      </Button>
    </div>
  );
}
