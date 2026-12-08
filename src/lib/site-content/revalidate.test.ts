import { beforeEach, describe, expect, it, vi } from 'vitest';

const { revalidatePath, isSiteAdmin } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  isSiteAdmin: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('@/lib/site-admin', () => ({ isSiteAdmin }));

import { revalidateSiteContent } from './revalidate';

describe('revalidateSiteContent', () => {
  beforeEach(() => {
    revalidatePath.mockReset();
    isSiteAdmin.mockReset();
  });

  it('does nothing for a caller who is not the Site Admin', async () => {
    isSiteAdmin.mockResolvedValue(false);
    await expect(revalidateSiteContent('bad-token')).resolves.toEqual({ ok: false });
    await expect(revalidateSiteContent(undefined)).resolves.toEqual({ ok: false });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('revalidates the public Site Content pages for the Site Admin', async () => {
    isSiteAdmin.mockResolvedValue(true);
    await expect(revalidateSiteContent('good-token')).resolves.toEqual({ ok: true });
    expect(isSiteAdmin).toHaveBeenCalledWith('good-token');
    expect(revalidatePath.mock.calls).toEqual([
      ['/'],
      ['/blog'],
      ['/portfolio'],
      ['/blog', 'layout'],
    ]);
  });
});
