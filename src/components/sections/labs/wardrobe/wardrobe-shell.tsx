'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Container, Section } from '@/components/ui';
import {
  LabsSessionChecking,
  LabsSignInGate,
} from '@/components/sections/labs/labs-sign-in-gate';
import { wardrobe } from '@/data';
import { useSiteAuth } from '@/hooks/use-site-auth';
import { cn } from '@/lib/utils';
import { isWardrobeDemo } from '@/lib/wardrobe/default-store';
import { WardrobeProvider } from './wardrobe-provider';

const NAV = [
  { href: '/labs/wardrobe', label: 'Items' },
  { href: '/labs/wardrobe/add', label: 'Add' },
  { href: '/labs/wardrobe/places', label: 'Storage' },
];

export function WardrobeShell({ children }: { children: React.ReactNode }) {
  const { session, isLoading } = useSiteAuth();
  const pathname = usePathname() || '/labs/wardrobe';

  if (!isWardrobeDemo) {
    if (isLoading) return <LabsSessionChecking label={wardrobe.checkingSessionLabel} />;
    if (session === null || session.status !== 'authenticated') {
      return (
        <LabsSignInGate
          heading={wardrobe.unauthenticatedHeading}
          description={wardrobe.unauthenticatedDescription}
          signInLabel={wardrobe.signInLabel}
          nextPath={pathname}
        />
      );
    }
  }

  return (
    <Section className="py-6 md:py-8">
      <Container size="full">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border)]">
          <h1 className="font-display text-2xl tracking-tight text-[var(--foreground)]">
            {wardrobe.heading}
          </h1>
          <nav aria-label="Wardrobe" className="flex gap-1">
            {NAV.map(({ href, label }) => {
              const current = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    '-mb-px border-b-2 px-3 py-2 font-body text-sm',
                    current
                      ? 'border-[var(--primary)] text-[var(--foreground)]'
                      : 'border-transparent text-[var(--mono-500)] hover:text-[var(--foreground)]',
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
        <WardrobeProvider>
          <div className="space-y-5">{children}</div>
        </WardrobeProvider>
      </Container>
    </Section>
  );
}
