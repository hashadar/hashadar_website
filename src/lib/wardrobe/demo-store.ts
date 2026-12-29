import { emptyItem, type Item, type Place, type WardrobeStore } from './types';

/**
 * In-memory store for local development and tests. All data is made up; nothing
 * is saved and no AWS call is made.
 */
export function createDemoWardrobeStore(): WardrobeStore {
  let nextId = 1;
  const id = () => `demo-${nextId++}`;
  const places: Place[] = [
    { id: 'room', name: 'Demo room', kind: 'room', parentId: null, sortOrder: 0 },
    { id: 'unit', name: 'Demo wardrobe', kind: 'unit', parentId: 'room', sortOrder: 0 },
    { id: 'shelf-1', name: 'Top shelf', kind: 'shelf', parentId: 'unit', sortOrder: 0 },
    { id: 'rail-1', name: 'Rail', kind: 'rail', parentId: 'unit', sortOrder: 1 },
  ];
  const items: Item[] = [];
  const blobs = new Map<string, string>();

  const sample = (name: string, category: Item['category'], colour: string, placeId: string) =>
    items.push({
      ...emptyItem({ name, category, colours: [colour], placeId, needsReview: false }),
      id: id(),
      createdAt: new Date(2026, 0, items.length + 1).toISOString(),
    });
  sample('Sample jumper', 'layer', 'navy', 'shelf-1');
  sample('Sample shirt', 'top', 'white', 'rail-1');
  sample('Sample trousers', 'bottom', 'grey', 'rail-1');

  const find = <T extends { id: string }>(list: T[], target: string): T => {
    const found = list.find((entry) => entry.id === target);
    if (!found) throw new Error('Not found.');
    return found;
  };

  return {
    async listPlaces() {
      return places.map((p) => ({ ...p }));
    },
    async createPlace(input) {
      const place = { ...input, id: id() };
      places.push(place);
      return { ...place };
    },
    async updatePlace(target, patch) {
      return { ...Object.assign(find(places, target), patch) };
    },
    async deletePlace(target) {
      places.splice(places.indexOf(find(places, target)), 1);
    },
    async listItems() {
      return items.map((i) => ({ ...i }));
    },
    async createItem(input) {
      const item = { ...emptyItem(input), id: id(), createdAt: new Date().toISOString() };
      items.push(item);
      return { ...item };
    },
    async updateItem(target, patch) {
      return { ...Object.assign(find(items, target), patch) };
    },
    async deleteItem(item) {
      items.splice(items.indexOf(find(items, item.id)), 1);
    },
    async putImage(itemId, name, blob) {
      const key = `items/${itemId}/${name}`;
      blobs.set(key, URL.createObjectURL(blob));
      return key;
    },
    async imageUrl(key) {
      const url = blobs.get(key);
      if (!url) throw new Error('Image not found.');
      return url;
    },
    async suggestTags() {
      return { name: 'Demo suggestion', category: 'top', colours: ['blue'], warmth: 2 };
    },
    async fetchProduct() {
      throw new Error('Shop links need the live backend; demo mode cannot fetch them.');
    },
  };
}
