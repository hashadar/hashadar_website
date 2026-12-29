import { cn } from '@/lib/utils';

export const field =
  'w-full border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-body text-base text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]';
export const label = 'block space-y-1 font-body text-sm text-[var(--mono-500)]';
export const quietButton =
  'font-body text-sm text-[var(--foreground)] underline underline-offset-4 disabled:opacity-40';
export const chip = (on: boolean) =>
  cn(
    'border px-3 py-1.5 font-body text-sm transition-colors',
    on
      ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
      : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)]',
  );

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

export const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
