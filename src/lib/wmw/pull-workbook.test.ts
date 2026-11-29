import { describe, expect, it, vi } from 'vitest';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import {
  pullWorkbookAsSiteAdmin,
  WMW_NOT_SITE_ADMIN_REASON,
} from '@/lib/wmw/pull-workbook';

describe('pullWorkbookAsSiteAdmin', () => {
  it.each([undefined, null, '', 'forged.jwt.token', 42])(
    'refuses %j without pulling the Workbook',
    async (token) => {
      const isSiteAdmin = vi.fn(async (value: unknown) => value === 'good.jwt.token');
      const pullTabs = vi.fn(async () => createSampleWorkbookRaw());
      await expect(pullWorkbookAsSiteAdmin({ isSiteAdmin, pullTabs }, token)).rejects.toThrow(
        WMW_NOT_SITE_ADMIN_REASON,
      );
      expect(isSiteAdmin).toHaveBeenCalledWith(token);
      expect(pullTabs).not.toHaveBeenCalled();
    },
  );

  it('pulls the Workbook for the Site Admin', async () => {
    const raw = createSampleWorkbookRaw();
    const pullTabs = vi.fn(async () => raw);
    await expect(
      pullWorkbookAsSiteAdmin({ isSiteAdmin: async () => true, pullTabs }, 'good.jwt.token'),
    ).resolves.toBe(raw);
    expect(pullTabs).toHaveBeenCalledTimes(1);
  });
});
