import { describe, expect, it, vi } from 'vitest';
import { createAmplifyWardrobeStore, type WardrobeDataClient, type WardrobeFiles } from './amplify-store';
import { captureFromLink, captureItem } from './capture';
import { createDemoWardrobeStore } from './demo-store';
import { filterItems, NO_FILTERS } from './filters';
import { toAlpha, visibleBox } from './mask';
import { moveAmongSiblings, orderedPlaces, placePath } from './places';
import { parseTagSuggestion } from './tags';

describe('places and filters', () => {
  it('orders the tree, names the path and searches by place', async () => {
    const store = createDemoWardrobeStore();
    const places = await store.listPlaces();
    const items = await store.listItems();

    expect(orderedPlaces(places).map((p) => p.depth)).toEqual([0, 1, 2, 2]);
    expect(placePath(places, 'shelf-1')).toBe('Demo room › Demo wardrobe › Top shelf');
    expect(filterItems(items, places, { ...NO_FILTERS, placeId: 'unit' })).toHaveLength(3);
    expect(filterItems(items, places, { ...NO_FILTERS, query: 'navy shelf' }).map((i) => i.name)).toEqual([
      'Sample jumper',
    ]);
    expect(filterItems(items, places, { ...NO_FILTERS, placeId: 'none' })).toEqual([]);
  });

  it('swaps neighbours when moving a place', async () => {
    const places = await createDemoWardrobeStore().listPlaces();
    expect(moveAmongSiblings(places, 'rail-1', -1)).toEqual([
      { id: 'rail-1', sortOrder: 0 },
      { id: 'shelf-1', sortOrder: 1 },
    ]);
    expect(moveAmongSiblings(places, 'shelf-1', -1)).toEqual([]);
  });
});

describe('suggestions and masks', () => {
  it('drops anything malformed from a model reply', () => {
    expect(
      parseTagSuggestion({ name: ' Tee ', category: 'hat', colours: ['Blue', 3], warmth: 9 }),
    ).toEqual({ name: 'Tee', colours: ['blue'] });
  });

  it('stretches the mask and finds what is visible', () => {
    expect([...toAlpha([0, 0.02, 0.5, 1])]).toEqual([0, 0, 128, 255]);
    const rgba = new Uint8ClampedArray(10 * 10 * 4);
    rgba[(4 * 10 + 5) * 4 + 3] = 255;
    expect(visibleBox(rgba, 10, 10, 0)).toEqual({ x: 5, y: 4, width: 1, height: 1 });
    expect(visibleBox(new Uint8ClampedArray(16), 2, 2)).toBeNull();
  });
});

describe('capture', () => {
  const photo = new Blob(['x'], { type: 'image/webp' });
  const createUrl = () => vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x' }));

  it('saves the cut-out as the cover and applies suggestions', async () => {
    createUrl();
    const store = createDemoWardrobeStore();
    const { item, tagError } = await captureItem(store, { original: photo, cutout: photo }, 'shelf-1');
    expect(tagError).toBeNull();
    expect(item).toMatchObject({ placeId: 'shelf-1', name: 'Demo suggestion', needsReview: true });
    expect(item.coverKey).toMatch(/cutout\.webp$/);
    expect(item.imageKeys).toHaveLength(2);
  });

  it('keeps the item when only tagging fails, and removes it when saving fails', async () => {
    createUrl();
    const store = createDemoWardrobeStore();
    store.suggestTags = async () => {
      throw new Error('no model');
    };
    await expect(captureItem(store, { original: photo, cutout: null }, null)).resolves.toMatchObject({
      tagError: 'no model',
    });
    const before = (await store.listItems()).length;
    store.putImage = async () => {
      throw new Error('offline');
    };
    await expect(captureItem(store, { original: photo, cutout: null }, null)).rejects.toThrow('offline');
    await expect(captureFromLink(store, 'https://shop.example/x', null)).rejects.toThrow();
    expect(await store.listItems()).toHaveLength(before);
  });
});

describe('Amplify store', () => {
  const files = (result: string): WardrobeFiles => {
    let reads = 0;
    return {
      upload: vi.fn(),
      url: vi.fn(),
      readText: vi.fn(async () => (reads++ ? result : null)),
      remove: vi.fn(async () => {}),
    };
  };
  const client = (list = vi.fn()) =>
    ({
      models: { WardrobePlace: { list }, WardrobeItem: { list } },
      mutations: { startWardrobeAssist: vi.fn(async () => ({ data: null })) },
    }) as unknown as WardrobeDataClient;

  it('follows every page of a list', async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ data: [{ id: 'a' }], nextToken: 't' })
      .mockResolvedValueOnce({ data: [{ id: 'b' }] });
    const store = createAmplifyWardrobeStore({ client: client(list), files: files('{}') });
    expect((await store.listItems()).map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('waits for the job result, then removes it', async () => {
    const storage = files(JSON.stringify({ status: 'done', output: { name: 'Coat' } }));
    const store = createAmplifyWardrobeStore({ client: client(), files: storage, pollMs: 1, newJobId: () => 'job-12345' });
    await expect(store.suggestTags('items/a/photo.webp')).resolves.toEqual({ name: 'Coat' });
    expect(storage.remove).toHaveBeenCalledWith('jobs/job-12345.json');
  });

  it('reports a failed job', async () => {
    const storage = files(JSON.stringify({ status: 'error', message: 'The shop refused the request (403).' }));
    const store = createAmplifyWardrobeStore({ client: client(), files: storage, pollMs: 1 });
    await expect(store.fetchProduct('a', 'https://shop.example')).rejects.toThrow('403');
  });
});
