import { afterEach, describe, expect, it, vi } from 'vitest';

const pullWmwWorkbookTabs = vi.fn();
vi.mock('@/lib/wmw/pull-workbook-action', () => ({
  pullWmwWorkbookTabs: (token: unknown) => pullWmwWorkbookTabs(token),
}));

const fetchAuthSession = vi.fn();
vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: () => fetchAuthSession(),
}));

import {
  createServerPullWorkbookSource,
  getDefaultWmw,
  resetDefaultWmwCache,
  resolveDefaultWorkbookSource,
} from '@/lib/wmw-default';
import { createSampleWorkbookRaw } from '@/lib/wmw/fixtures/sample-workbook';
import { WMW_WORKBOOK_NOT_CONFIGURED_REASON } from '@/lib/wmw/config';

afterEach(() => {
  resetDefaultWmwCache();
  pullWmwWorkbookTabs.mockReset();
  fetchAuthSession.mockReset();
});

describe('WMW default wiring (CI without Google secrets)', () => {
  it('defaults to a Server Action workbook source', async () => {
    fetchAuthSession.mockResolvedValue({ tokens: undefined });
    pullWmwWorkbookTabs.mockRejectedValue(new Error(WMW_WORKBOOK_NOT_CONFIGURED_REASON));
    const source = resolveDefaultWorkbookSource();
    await expect(source.pullTabs()).rejects.toThrow(/not configured/i);
  });

  it('sends the Amplify session ID token to the Server Action', async () => {
    const raw = createSampleWorkbookRaw();
    fetchAuthSession.mockResolvedValue({
      tokens: { idToken: { toString: () => 'admin.jwt.token' } },
    });
    pullWmwWorkbookTabs.mockResolvedValue(raw);
    await expect(createServerPullWorkbookSource().pullTabs()).resolves.toEqual(raw);
    expect(pullWmwWorkbookTabs).toHaveBeenCalledWith('admin.jwt.token');
  });

  it('sends no token when there is no session (the server then refuses)', async () => {
    fetchAuthSession.mockRejectedValue(new Error('Amplify not configured'));
    pullWmwWorkbookTabs.mockRejectedValue(new Error('refused'));
    await expect(createServerPullWorkbookSource().pullTabs()).rejects.toThrow('refused');
    expect(pullWmwWorkbookTabs).toHaveBeenCalledWith(null);
  });

  it('allows injecting a pullTabs override for tests', async () => {
    const raw = createSampleWorkbookRaw();
    const source = createServerPullWorkbookSource(async () => raw);
    await expect(source.pullTabs()).resolves.toEqual(raw);
  });

  it('builds a facade that loads an empty Snapshot without crashing', async () => {
    const client = await getDefaultWmw();
    await expect(client.getSnapshot()).resolves.toBeNull();
  });

  it('Refresh fails clearly when the Workbook source is not configured', async () => {
    const client = await getDefaultWmw({
      pullTabs: async () => {
        throw new Error(WMW_WORKBOOK_NOT_CONFIGURED_REASON);
      },
    });
    await expect(client.refresh()).rejects.toThrow(/not configured/i);
  });
});
