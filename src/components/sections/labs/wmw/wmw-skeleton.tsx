import { cn } from '@/lib/utils';

export function WmwSkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-pulse rounded-md bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]',
        className,
      )}
    />
  );
}

/** Layout-matched placeholder for the Overview while the Snapshot loads. */
export function WmwOverviewSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <WmwSkeletonBlock className="h-4 w-24" />
        <WmwSkeletonBlock className="h-10 w-56" />
      </div>
      <WmwSkeletonBlock className="h-56 w-full" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <WmwSkeletonBlock key={i} className="h-16" />
        ))}
      </div>
      <WmwSkeletonBlock className="h-3 w-full" />
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <WmwSkeletonBlock key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

export function WmwDetailSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <span className="sr-only">{label}</span>
      <WmwSkeletonBlock className="h-8 w-64" />
      <WmwSkeletonBlock className="h-48 w-full" />
      <WmwSkeletonBlock className="h-24 w-full" />
    </div>
  );
}
