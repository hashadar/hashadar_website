'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createDefaultWardrobeStore } from '@/lib/wardrobe/default-store';
import type { Item, Place, WardrobeStore } from '@/lib/wardrobe/types';
import { errorMessage } from './wardrobe-ui';

export type WardrobeData = {
  store: WardrobeStore;
  items: Item[];
  places: Place[];
  /** Re-reads everything after a change. */
  refresh: () => Promise<void>;
};

const WardrobeContext = createContext<WardrobeData | null>(null);

export function useWardrobe(): WardrobeData {
  const value = useContext(WardrobeContext);
  if (!value) throw new Error('useWardrobe needs a WardrobeProvider.');
  return value;
}

export function WardrobeProvider({
  children,
  createStore = createDefaultWardrobeStore,
}: {
  children: ReactNode;
  createStore?: () => Promise<WardrobeStore>;
}) {
  const [store, setStore] = useState<WardrobeStore | null>(null);
  const [data, setData] = useState<{ items: Item[]; places: Place[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (from: WardrobeStore) => {
    try {
      const [items, places] = await Promise.all([from.listItems(), from.listPlaces()]);
      setData({ items, places });
      setError(null);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    createStore()
      .then((created) => {
        if (cancelled) return;
        setStore(created);
        return load(created);
      })
      .catch((caught) => setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [createStore, load]);

  const value = useMemo(
    () => (store && data ? { store, ...data, refresh: () => load(store) } : null),
    [store, data, load],
  );

  if (!value) {
    return (
      <p role={error ? 'alert' : 'status'} className="font-body text-sm text-[var(--mono-500)]">
        {error ? `Could not load the wardrobe: ${error}` : 'Loading your wardrobe…'}
      </p>
    );
  }

  return (
    <WardrobeContext.Provider value={value}>
      {error ? (
        <p role="alert" className="font-body text-sm text-[var(--wmw-loss)]">
          {error}
        </p>
      ) : null}
      {children}
    </WardrobeContext.Provider>
  );
}
