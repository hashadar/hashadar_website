'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button, Text } from '@/components/ui';
import { captureFromLink, captureItem } from '@/lib/wardrobe/capture';
import { prepareImage } from '@/lib/wardrobe/images';
import { PlaceSelect } from './place-select';
import { useWardrobe } from './wardrobe-provider';
import { errorMessage, field, label, quietButton } from './wardrobe-ui';

type Job = {
  id: number;
  title: string;
  state: 'waiting' | 'working' | 'done' | 'failed';
  note: string;
  itemId?: string;
};

const PLACE_MEMORY = 'wardrobe.addPlace';

export function WardrobeAdd({ prepare = prepareImage }: { prepare?: typeof prepareImage }) {
  const { store, places, refresh } = useWardrobe();
  const [remembered, setPlace] = useState(() =>
    typeof window === 'undefined' ? '' : (window.localStorage?.getItem(PLACE_MEMORY) ?? ''),
  );
  const placeId = places.some((place) => place.id === remembered) ? remembered : '';
  const [jobs, setJobs] = useState<Job[]>([]);
  const [url, setUrl] = useState('');
  const queue = useRef<Promise<void>>(Promise.resolve());
  const nextId = useRef(1);

  const choosePlace = (value: string) => {
    setPlace(value);
    window.localStorage?.setItem(PLACE_MEMORY, value);
  };

  const update = (id: number, patch: Partial<Job>) =>
    setJobs((current) => current.map((job) => (job.id === id ? { ...job, ...patch } : job)));

  /** One at a time, so a phone is not asked to process many photos at once. */
  function enqueue(title: string, run: (id: number) => Promise<void>) {
    const id = nextId.current++;
    setJobs((current) => [{ id, title, state: 'waiting', note: 'Waiting' }, ...current]);
    queue.current = queue.current.then(async () => {
      update(id, { state: 'working', note: 'Working…' });
      try {
        await run(id);
      } catch (error) {
        update(id, { state: 'failed', note: errorMessage(error) });
      }
      await refresh();
    });
  }

  function addPhotos(files: FileList | null) {
    for (const file of Array.from(files ?? [])) {
      const place = placeId || null;
      enqueue(file.name, async (id) => {
        update(id, { note: 'Removing the background…' });
        const prepared = await prepare(file);
        const { item, tagError } = await captureItem(store, prepared, place, (saved) =>
          update(id, { itemId: saved.id, note: 'Saved. Reading the details…' }),
        );
        update(id, {
          state: 'done',
          title: item.name,
          itemId: item.id,
          note: tagError ? `Saved without details: ${tagError}` : 'Saved. Check the details when you can.',
        });
      });
    }
  }

  function addLink(event: React.FormEvent) {
    event.preventDefault();
    const link = url.trim();
    if (!link) return;
    const place = placeId || null;
    setUrl('');
    enqueue(link, async (id) => {
      update(id, { note: 'Fetching pictures…' });
      const item = await captureFromLink(store, link, place);
      update(id, { state: 'done', title: item.name, itemId: item.id, note: 'Saved.' });
    });
  }

  const pending = jobs.filter((job) => job.state === 'waiting' || job.state === 'working').length;
  const picker =
    'inline-flex cursor-pointer items-center border border-[var(--border)] px-4 py-2 font-body text-sm focus-within:ring-2 focus-within:ring-[var(--primary)]';

  return (
    <div className="max-w-xl space-y-8">
      <label className={label}>
        File them in
        <PlaceSelect places={places} value={placeId} onChange={choosePlace} />
      </label>
      {places.length === 0 ? (
        <Text variant="muted" size="xs">
          <Link href="/labs/wardrobe/places" className="underline underline-offset-4">
            Set up your storage
          </Link>{' '}
          first, or file them later.
        </Text>
      ) : null}

      <div className="space-y-2">
        <Text size="xs">Photos, one item in each, on a plain background.</Text>
        <div className="flex flex-wrap gap-3">
          <label className={`${picker} bg-[var(--primary)] text-white`}>
            Take a photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => {
                addPhotos(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
          <label className={picker}>
            Choose photos
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                addPhotos(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      <form onSubmit={addLink} className="space-y-2">
        <label className={label}>
          Or paste a shop page or picture address
          <input
            type="url"
            className={field}
            placeholder="https://"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        <Button size="xs" variant="outline" type="submit">
          Fetch
        </Button>
      </form>

      {jobs.length ? (
        <div>
          <Text variant="muted" size="xs" role="status">
            {pending ? `${pending} still going. Keep this page open.` : 'All finished.'}
          </Text>
          <ul className="mt-2 border-t border-[var(--border)]">
            {jobs.map((job) => (
              <li key={job.id} className="flex items-baseline justify-between gap-3 border-b border-[var(--border)] py-2">
                <span className="min-w-0">
                  <span className="block truncate font-body text-sm">{job.title}</span>
                  <span
                    className={`block font-body text-xs ${job.state === 'failed' ? 'text-[var(--wmw-loss)]' : 'text-[var(--mono-500)]'}`}
                  >
                    {job.note}
                  </span>
                </span>
                {job.state === 'done' && job.itemId ? (
                  <Link href={`/labs/wardrobe/items/${job.itemId}`} className={quietButton}>
                    Check
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
