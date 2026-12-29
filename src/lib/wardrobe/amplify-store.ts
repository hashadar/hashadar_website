import { parseTagSuggestion } from './tags';
import {
  emptyItem,
  type Item,
  type Place,
  type ProductResult,
  type WardrobeStore,
} from './types';

export const WARDROBE_BUCKET = 'wardrobeImages';

type Result<T> = { data: T; errors?: Array<{ message: string }> | null; nextToken?: string | null };

type Model = {
  list(input?: { limit?: number; nextToken?: string | null }): Promise<Result<unknown[]>>;
  create(input: Record<string, unknown>): Promise<Result<unknown>>;
  update(input: Record<string, unknown>): Promise<Result<unknown>>;
  delete(input: { id: string }): Promise<Result<unknown>>;
};

export type WardrobeDataClient = {
  models: { WardrobePlace: Model; WardrobeItem: Model };
  mutations: {
    startWardrobeAssist(input: {
      jobId: string;
      task: 'tag' | 'link';
      itemId?: string;
      imageKey?: string;
      url?: string;
    }): Promise<Result<unknown>>;
  };
};

export type WardrobeFiles = {
  upload(path: string, blob: Blob): Promise<void>;
  url(path: string): Promise<string>;
  readText(path: string): Promise<string | null>;
  remove(path: string): Promise<void>;
};

function unwrap<T>(result: Result<T>): NonNullable<T> {
  if (result.errors?.length) {
    throw new Error(result.errors.map((e) => e.message).join('; '));
  }
  if (result.data == null) throw new Error('The request returned no data.');
  return result.data;
}

async function listAll(model: Model): Promise<Record<string, unknown>[]> {
  const rows: unknown[] = [];
  let nextToken: string | null | undefined;
  do {
    const page: Result<unknown[]> = await model.list({ limit: 500, nextToken });
    rows.push(...unwrap(page));
    nextToken = page.nextToken;
  } while (nextToken);
  return rows.filter(Boolean) as Record<string, unknown>[];
}

const str = (value: unknown) => (typeof value === 'string' ? value : '');
const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export function toItem(row: Record<string, unknown>): Item {
  const defaults = emptyItem();
  return {
    id: str(row.id),
    createdAt: str(row.createdAt),
    name: str(row.name) || defaults.name,
    category: (str(row.category) || defaults.category) as Item['category'],
    colours: strings(row.colours),
    pattern: str(row.pattern),
    brand: str(row.brand),
    size: str(row.size),
    warmth: typeof row.warmth === 'number' ? row.warmth : defaults.warmth,
    notes: str(row.notes),
    placeId: str(row.placeId) || null,
    status: (str(row.status) || defaults.status) as Item['status'],
    sourceUrl: str(row.sourceUrl),
    imageKeys: strings(row.imageKeys),
    coverKey: str(row.coverKey) || null,
    needsReview: row.needsReview === true,
  };
}

export function toPlace(row: Record<string, unknown>): Place {
  return {
    id: str(row.id),
    name: str(row.name),
    kind: (str(row.kind) || 'box') as Place['kind'],
    parentId: str(row.parentId) || null,
    sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : 0,
  };
}

export type AmplifyStoreOptions = {
  client: WardrobeDataClient;
  files: WardrobeFiles;
  pollMs?: number;
  timeoutMs?: number;
  newJobId?: () => string;
};

export function createAmplifyWardrobeStore({
  client,
  files,
  pollMs = 2000,
  timeoutMs = 120_000,
  newJobId = () => crypto.randomUUID(),
}: AmplifyStoreOptions): WardrobeStore {
  const { WardrobePlace, WardrobeItem } = client.models;
  const row = (result: Result<unknown>) => unwrap(result) as Record<string, unknown>;

  /** Starts a background job and waits for the result file it writes. */
  async function runJob(input: {
    task: 'tag' | 'link';
    itemId?: string;
    imageKey?: string;
    url?: string;
  }): Promise<unknown> {
    const jobId = newJobId();
    const started = await client.mutations.startWardrobeAssist({ jobId, ...input });
    if (started.errors?.length) {
      throw new Error(started.errors.map((e) => e.message).join('; '));
    }
    const path = `jobs/${jobId}.json`;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, pollMs));
      const body = await files.readText(path);
      if (body === null) continue;
      await files.remove(path).catch(() => {});
      const envelope = JSON.parse(body) as { status: string; output?: unknown; message?: string };
      if (envelope.status !== 'done') throw new Error(envelope.message || 'The job failed.');
      return envelope.output;
    }
    throw new Error('The job took too long. Try again.');
  }

  return {
    async listPlaces() {
      return (await listAll(WardrobePlace)).map(toPlace);
    },
    async createPlace(input) {
      return toPlace(row(await WardrobePlace.create({ ...input })));
    },
    async updatePlace(id, patch) {
      return toPlace(row(await WardrobePlace.update({ id, ...patch })));
    },
    async deletePlace(id) {
      unwrap(await WardrobePlace.delete({ id }));
    },
    async listItems() {
      return (await listAll(WardrobeItem)).map(toItem);
    },
    async createItem(input) {
      return toItem(row(await WardrobeItem.create({ ...emptyItem(input) })));
    },
    async updateItem(id, patch) {
      return toItem(row(await WardrobeItem.update({ id, ...patch })));
    },
    async deleteItem(item) {
      unwrap(await WardrobeItem.delete({ id: item.id }));
      await Promise.all(item.imageKeys.map((key) => files.remove(key).catch(() => {})));
    },
    async putImage(itemId, name, blob) {
      const key = `items/${itemId}/${name}`;
      await files.upload(key, blob);
      return key;
    },
    imageUrl: (key) => files.url(key),
    async suggestTags(imageKey) {
      return parseTagSuggestion(await runJob({ task: 'tag', imageKey }));
    },
    async fetchProduct(itemId, url): Promise<ProductResult> {
      const output = (await runJob({ task: 'link', itemId, url })) as Partial<ProductResult>;
      return {
        name: str(output?.name) || undefined,
        brand: str(output?.brand) || undefined,
        imageKeys: strings(output?.imageKeys),
      };
    },
  };
}
