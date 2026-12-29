import { SitePage } from '@/components/layout/site-page';
import { WardrobeShell } from '@/components/sections/labs/wardrobe/wardrobe-shell';

export default function WardrobeLayout({ children }: { children: React.ReactNode }) {
  return (
    <SitePage mainClassName="min-h-screen pt-20">
      <WardrobeShell>{children}</WardrobeShell>
    </SitePage>
  );
}
