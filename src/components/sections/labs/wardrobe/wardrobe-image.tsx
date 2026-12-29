'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { useWardrobe } from './wardrobe-provider';

/** A private image. Its signed address is short-lived, so it is not run through next/image. */
export function WardrobeImage({
  imageKey,
  alt,
  className,
}: {
  imageKey: string | null;
  alt: string;
  className?: string;
}) {
  const { store } = useWardrobe();
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!imageKey) return;
    let cancelled = false;
    store
      .imageUrl(imageKey)
      .then((url) => {
        if (!cancelled) setLoaded({ key: imageKey, url });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [imageKey, store]);

  return (
    <div className={cn('flex aspect-[3/4] items-center justify-center bg-[var(--muted)] p-2', className)}>
      {loaded && loaded.key === imageKey ? (
        // eslint-disable-next-line @next/next/no-img-element -- private signed URL
        <img src={loaded.url} alt={alt} loading="lazy" className="max-h-full max-w-full object-contain" />
      ) : (
        <span className="font-body text-xs text-[var(--mono-500)]">{imageKey ? '' : 'No picture'}</span>
      )}
    </div>
  );
}
