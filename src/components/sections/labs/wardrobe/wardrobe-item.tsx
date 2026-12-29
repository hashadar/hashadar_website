'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Text } from '@/components/ui';
import { CATEGORIES, ITEM_STATUSES, type Item } from '@/lib/wardrobe/types';
import { prepareImage } from '@/lib/wardrobe/images';
import { PlaceSelect } from './place-select';
import { WardrobeImage } from './wardrobe-image';
import { STATUS_LABELS } from './wardrobe-inventory';
import { useWardrobe } from './wardrobe-provider';
import { capitalise, errorMessage, field, label, quietButton } from './wardrobe-ui';

export function WardrobeItem({ itemId }: { itemId: string }) {
  const { items } = useWardrobe();
  const item = items.find((entry) => entry.id === itemId);
  if (!item) {
    return (
      <Text variant="muted" size="sm">
        That item is not here.{' '}
        <Link href="/labs/wardrobe" className="underline underline-offset-4">
          Back to your items
        </Link>
      </Text>
    );
  }
  return <ItemForm key={item.id} item={item} />;
}

function ItemForm({ item }: { item: Item }) {
  const { store, places, refresh } = useWardrobe();
  const router = useRouter();
  const [draft, setDraft] = useState({ ...item, colourText: item.colours.join(', ') });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [confirming, setConfirming] = useState(false);

  const set = (patch: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...patch }));

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      await refresh();
      setMessage({ text: done, failed: false });
    } catch (error) {
      setMessage({ text: errorMessage(error), failed: true });
    } finally {
      setBusy(false);
    }
  }

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    void run(
      () =>
        store.updateItem(item.id, {
          name: draft.name.trim() || 'New item',
          category: draft.category,
          colours: draft.colourText.split(',').map((c) => c.trim().toLowerCase()).filter(Boolean),
          pattern: draft.pattern.trim(),
          brand: draft.brand.trim(),
          size: draft.size.trim(),
          warmth: draft.warmth,
          notes: draft.notes.trim(),
          placeId: draft.placeId,
          status: draft.status,
          needsReview: false,
        }),
      'Saved.',
    );
  };

  const addPicture = (file: File | undefined) => {
    if (!file) return;
    void run(async () => {
      const prepared = await prepareImage(file);
      const blob = prepared.cutout ?? prepared.original;
      const extension = blob.type === 'image/png' ? 'png' : 'webp';
      const key = await store.putImage(item.id, `added-${Date.now()}.${extension}`, blob);
      await store.updateItem(item.id, { imageKeys: [...item.imageKeys, key], coverKey: key });
    }, 'Picture added.');
  };

  const text = (name: 'name' | 'brand' | 'size' | 'pattern', title: string) => (
    <label className={label}>
      {title}
      <input className={field} value={draft[name]} onChange={(e) => set({ [name]: e.target.value })} />
    </label>
  );

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <div className="space-y-3">
        <WardrobeImage imageKey={item.coverKey} alt={item.name} />
        {item.imageKeys.length > 1 ? (
          <ul className="grid grid-cols-4 gap-2" aria-label="Pictures">
            {item.imageKeys.map((key, index) => (
              <li key={key}>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Use picture ${index + 1}`}
                  aria-pressed={key === item.coverKey}
                  className={`block w-full ${key === item.coverKey ? 'outline-2 outline-[var(--primary)] outline-solid' : ''}`}
                  onClick={() => void run(() => store.updateItem(item.id, { coverKey: key }), 'Picture changed.')}
                >
                  <WardrobeImage imageKey={key} alt="" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <label className={`${quietButton} cursor-pointer`}>
          Add a picture
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              addPicture(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {item.sourceUrl.startsWith('https://') ? (
          <a href={item.sourceUrl} target="_blank" rel="noreferrer" className={`block ${quietButton}`}>
            Shop page
          </a>
        ) : null}
      </div>

      <form onSubmit={save} className="max-w-xl space-y-4">
        {item.needsReview ? (
          <Text variant="accent" size="xs">
            Suggested details. Correct anything wrong, then save.
          </Text>
        ) : null}
        {text('name', 'Name')}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Type
            <select className={field} value={draft.category} onChange={(e) => set({ category: e.target.value as Item['category'] })}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {capitalise(category)}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Warmth
            <select className={field} value={draft.warmth} onChange={(e) => set({ warmth: Number(e.target.value) })}>
              <option value={1}>Light</option>
              <option value={2}>Medium</option>
              <option value={3}>Warm</option>
            </select>
          </label>
          <label className={label}>
            Colours
            <input className={field} value={draft.colourText} onChange={(e) => set({ colourText: e.target.value })} />
          </label>
          {text('pattern', 'Pattern')}
          {text('brand', 'Brand')}
          {text('size', 'Size')}
          <label className={label}>
            Where it lives
            <PlaceSelect places={places} value={draft.placeId ?? ''} onChange={(value) => set({ placeId: value || null })} />
          </label>
          <label className={label}>
            Status
            <select className={field} value={draft.status} onChange={(e) => set({ status: e.target.value as Item['status'] })}>
              {ITEM_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={label}>
          Notes
          <textarea className={field} rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <Button size="xs" type="submit" disabled={busy}>
            Save
          </Button>
          <Link href="/labs/wardrobe" className={quietButton}>
            All items
          </Link>
          <button
            type="button"
            className={`${quietButton} ml-auto !text-[var(--wmw-loss)]`}
            disabled={busy}
            onClick={() => {
              if (!confirming) return setConfirming(true);
              void run(async () => {
                await store.deleteItem(item);
                router.push('/labs/wardrobe');
              }, 'Deleted.');
            }}
          >
            {confirming ? 'Yes, delete it and its pictures' : 'Delete item'}
          </button>
        </div>
        {message ? (
          <p
            role={message.failed ? 'alert' : 'status'}
            className={`font-body text-sm ${message.failed ? 'text-[var(--wmw-loss)]' : 'text-[var(--mono-500)]'}`}
          >
            {message.text}
          </p>
        ) : null}
      </form>
    </div>
  );
}
