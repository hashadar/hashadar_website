import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WmwShell } from '@/components/sections/labs/wmw/wmw-shell';
import { WmwNav } from '@/components/sections/labs/wmw/wmw-nav';
import { SiteAuthProvider } from '@/hooks/use-site-auth';
import { wmw } from '@/data';
import { createMemorySiteAuth } from '@/lib/site-auth';

vi.mock('next/navigation', () => ({
  usePathname: () => '/labs/wmw',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/lib/wmw-default', () => ({
  getDefaultWmw: vi.fn(async () => ({
    getSnapshot: async () => null,
    refresh: async () => {
      throw new Error('unused');
    },
  })),
}));

afterEach(() => {
  cleanup();
});

describe('WmwShell', () => {
  it('blocks unauthenticated visitors from Overview content', async () => {
    render(
      <SiteAuthProvider auth={createMemorySiteAuth()}>
        <WmwShell>
          <p>Secret WMW content</p>
        </WmwShell>
      </SiteAuthProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByText(/Checking session/i)).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: wmw.unauthenticatedHeading,
      }),
    ).toHaveClass('text-2xl');
    expect(screen.queryByText('Secret WMW content')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: wmw.signInLabel })).toHaveAttribute(
      'href',
      `/login?next=${encodeURIComponent('/labs/wmw')}`,
    );
    expect(screen.getByRole('link', { name: wmw.signInLabel })).toHaveClass(
      'text-sm',
    );
  });

  it('shows shell chrome when authenticated', async () => {
    render(
      <SiteAuthProvider
        auth={createMemorySiteAuth({
          status: 'authenticated',
          email: 'owner@example.com',
        })}
      >
        <WmwShell>
          <p>Secret WMW content</p>
        </WmwShell>
      </SiteAuthProvider>,
    );

    expect(await screen.findByText(wmw.shell.heading)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: wmw.shell.nav.mobileLabel }),
    ).toBeInTheDocument();
    expect(screen.getByText('Secret WMW content')).toBeInTheDocument();
  });
});

describe('WmwNav', () => {
  it('splits Accounts into active and inactive groups', async () => {
    const user = userEvent.setup();
    render(
      <WmwNav
        accounts={{
          active: [
            { accountId: 'IBKR_ISA', accountName: 'IBKR ISA' },
            { accountId: 'CAR_PORSCHE', accountName: 'Porsche Taycan' },
          ],
          inactive: [{ accountId: 'CB_ETH', accountName: 'Coinbase ETH' }],
        }}
      />,
    );

    expect(
      screen.getByText(wmw.shell.nav.accountsGroupLabel),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Porsche Taycan' }),
    ).toHaveAttribute('href', '/labs/wmw/accounts/CAR_PORSCHE');

    // Inactive group is collapsed until opened.
    expect(
      screen.queryByRole('link', { name: 'Coinbase ETH' }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', {
        name: new RegExp(wmw.shell.nav.inactiveAccountsGroupLabel),
      }),
    );
    expect(screen.getByRole('link', { name: 'Coinbase ETH' })).toHaveAttribute(
      'href',
      '/labs/wmw/accounts/CB_ETH',
    );
  });

  it('filters Accounts with the search box when there are many', async () => {
    const user = userEvent.setup();
    const active = Array.from({ length: 8 }, (_, i) => ({
      accountId: `ACC_${i}`,
      accountName: i === 3 ? 'Special Saver' : `Account ${i}`,
    }));
    render(<WmwNav accounts={{ active, inactive: [] }} />);

    await user.type(
      screen.getAllByLabelText(wmw.shell.nav.searchLabel)[0]!,
      'special',
    );
    expect(
      screen.getByRole('link', { name: 'Special Saver' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Account 0' }),
    ).not.toBeInTheDocument();
  });

  it('opens the mobile account list from a button', async () => {
    const user = userEvent.setup();
    render(
      <WmwNav
        accounts={{
          active: [{ accountId: 'IBKR_ISA', accountName: 'IBKR ISA' }],
          inactive: [],
        }}
      />,
    );
    const toggle = screen.getByRole('button', {
      name: wmw.shell.nav.mobileLabel,
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});
