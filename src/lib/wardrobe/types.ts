/** Wardrobe lab domain types (docs/wardrobe/CONTEXT.md). */

export const CATEGORIES = [
  'top',
  'layer',
  'bottom',
  'outerwear',
  'shoes',
  'accessory',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const ITEM_STATUSES = ['stored', 'wash', 'lent', 'packed'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

/** A Place is a Room, a Unit inside a Room, or a Compartment inside a Unit. */
export const COMPARTMENT_KINDS = ['shelf', 'drawer', 'rail', 'hooks', 'box'] as const;
export type CompartmentKind = (typeof COMPARTMENT_KINDS)[number];
export type PlaceKind = 'room' | 'unit' | CompartmentKind;

export type Place = {
  id: string;
  name: string;
  kind: PlaceKind;
  parentId: string | null;
  sortOrder: number;
};

export type Item = {
  id: string;
  name: string;
  category: Category;
  colours: string[];
  pattern: string;
  brand: string;
  size: string;
  /** 1 light, 2 medium, 3 warm. */
  warmth: number;
  notes: string;
  placeId: string | null;
  status: ItemStatus;
  sourceUrl: string;
  /** Storage keys of every image kept for this Item. */
  imageKeys: string[];
  /** The image shown in lists; one of `imageKeys`. */
  coverKey: string | null;
  /** True until the Site Admin has checked the suggested details. */
  needsReview: boolean;
  createdAt: string;
};

export type NewItem = Partial<Omit<Item, 'id' | 'createdAt'>>;

export type TagSuggestion = Partial<
  Pick<Item, 'name' | 'category' | 'colours' | 'pattern' | 'brand' | 'warmth'>
>;

export type ProductResult = {
  name?: string;
  brand?: string;
  imageKeys: string[];
};

export interface WardrobeStore {
  listPlaces(): Promise<Place[]>;
  createPlace(input: Omit<Place, 'id'>): Promise<Place>;
  updatePlace(id: string, patch: Partial<Omit<Place, 'id'>>): Promise<Place>;
  deletePlace(id: string): Promise<void>;
  listItems(): Promise<Item[]>;
  createItem(input: NewItem): Promise<Item>;
  updateItem(id: string, patch: NewItem): Promise<Item>;
  deleteItem(item: Item): Promise<void>;
  putImage(itemId: string, name: string, blob: Blob): Promise<string>;
  imageUrl(key: string): Promise<string>;
  suggestTags(imageKey: string): Promise<TagSuggestion>;
  fetchProduct(itemId: string, url: string): Promise<ProductResult>;
}

export function emptyItem(input: NewItem = {}): Omit<Item, 'id' | 'createdAt'> {
  return {
    name: 'New item',
    category: 'other',
    colours: [],
    pattern: '',
    brand: '',
    size: '',
    warmth: 2,
    notes: '',
    placeId: null,
    status: 'stored',
    sourceUrl: '',
    imageKeys: [],
    coverKey: null,
    needsReview: true,
    ...input,
  };
}
