import { WardrobeInventory } from '@/components/sections/labs/wardrobe/wardrobe-inventory';
import { wardrobeMetadata } from '@/lib/wardrobe/metadata';

export const metadata = wardrobeMetadata;

export default function WardrobePage() {
  return <WardrobeInventory />;
}
