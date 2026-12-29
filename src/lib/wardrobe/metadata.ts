import type { Metadata } from 'next';
import { getPageData, site } from '@/data';

const page = getPageData('/labs/wardrobe');

/** Every Wardrobe page is private and not indexed. */
export const wardrobeMetadata: Metadata = {
  title: `${page.heading} - ${site.metadata.author}`,
  description: page.description,
  robots: { index: false, follow: false },
};
