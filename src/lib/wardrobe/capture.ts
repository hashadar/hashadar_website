import type { PreparedImage } from './images';
import type { Item, WardrobeStore } from './types';

const extension = (blob: Blob) => (blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp');

/** Files one photo as a new Item in a Place, then fills in suggested details. */
export async function captureItem(
  store: WardrobeStore,
  prepared: PreparedImage,
  placeId: string | null,
  onSaved?: (item: Item) => void,
): Promise<{ item: Item; tagError: string | null }> {
  let item = await store.createItem({ placeId });
  try {
    const keys = [await store.putImage(item.id, `photo.${extension(prepared.original)}`, prepared.original)];
    if (prepared.cutout) {
      keys.unshift(await store.putImage(item.id, `cutout.${extension(prepared.cutout)}`, prepared.cutout));
    }
    item = await store.updateItem(item.id, { imageKeys: keys, coverKey: keys[0] });
  } catch (error) {
    // Do not leave a picture-less Item behind.
    await store.deleteItem(item).catch(() => {});
    throw error;
  }
  onSaved?.(item);
  try {
    const tags = await store.suggestTags(item.coverKey as string);
    item = await store.updateItem(item.id, tags);
    return { item, tagError: null };
  } catch (error) {
    return { item, tagError: error instanceof Error ? error.message : 'Tagging failed.' };
  }
}

/** Creates an Item from a shop or image link. */
export async function captureFromLink(
  store: WardrobeStore,
  url: string,
  placeId: string | null,
): Promise<Item> {
  const item = await store.createItem({ placeId, sourceUrl: url });
  try {
    const product = await store.fetchProduct(item.id, url);
    if (product.imageKeys.length === 0) throw new Error('No pictures were found at that link.');
    const saved = await store.updateItem(item.id, {
      imageKeys: product.imageKeys,
      coverKey: product.imageKeys[0],
      ...(product.name ? { name: product.name.slice(0, 80) } : {}),
      ...(product.brand ? { brand: product.brand } : {}),
    });
    try {
      const tags = await store.suggestTags(saved.coverKey as string);
      return await store.updateItem(item.id, {
        ...tags,
        ...(product.name ? { name: saved.name } : {}),
        ...(product.brand ? { brand: saved.brand } : {}),
      });
    } catch {
      return saved;
    }
  } catch (error) {
    await store.deleteItem(item).catch(() => {});
    throw error;
  }
}
