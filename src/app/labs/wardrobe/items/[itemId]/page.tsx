import { WardrobeItem } from '@/components/sections/labs/wardrobe/wardrobe-item';
import { wardrobeMetadata } from '@/lib/wardrobe/metadata';

export const metadata = wardrobeMetadata;

export default async function WardrobeItemPage({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  return <WardrobeItem itemId={itemId} />;
}
