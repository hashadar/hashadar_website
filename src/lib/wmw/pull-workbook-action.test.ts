import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/wmw/amplify-hosting-secret', () => ({
  fetchAmplifyHostingSecret: vi.fn(async () => null),
}));

const { isSiteAdmin, resolveCredentials } = vi.hoisted(() => ({
  isSiteAdmin: vi.fn(async (token: unknown) => token === 'admin.jwt.token'),
  resolveCredentials: vi.fn(),
}));
vi.mock('@/lib/site-admin', () => ({
  isSiteAdmin: (token: unknown) => isSiteAdmin(token),
}));

vi.mock('@/lib/wmw/google-sa-credentials', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/wmw/google-sa-credentials')>();
  resolveCredentials.mockImplementation(actual.resolveGoogleServiceAccountCredentialsAsync);
  return {
    ...actual,
    resolveGoogleServiceAccountCredentialsAsync: () => resolveCredentials(),
  };
});

import { pullWmwWorkbookTabs } from '@/lib/wmw/pull-workbook-action';
import {
  WMW_SPREADSHEET_ID_ENV,
  WMW_WORKBOOK_NOT_CONFIGURED_REASON,
} from '@/lib/wmw/config';
import {
  WMW_GOOGLE_SERVICE_ACCOUNT_FILE_ENV,
  WMW_GOOGLE_SERVICE_ACCOUNT_JSON_ENV,
} from '@/lib/wmw/google-sa-credentials';
import { WMW_NOT_SITE_ADMIN_REASON } from '@/lib/wmw/pull-workbook';

const ORIGINAL_ENV = { ...process.env };

function clearWmwCredentialEnv() {
  delete process.env[WMW_GOOGLE_SERVICE_ACCOUNT_JSON_ENV];
  delete process.env[WMW_GOOGLE_SERVICE_ACCOUNT_FILE_ENV];
  delete process.env.secrets;
}

beforeEach(() => {
  isSiteAdmin.mockReset();
  isSiteAdmin.mockImplementation(async (token) => token === 'admin.jwt.token');
  resolveCredentials.mockClear();
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('pullWmwWorkbookTabs', () => {
  it.each([undefined, null, '', 'forged.jwt.token'])(
    'refuses %j before resolving credentials or calling Sheets',
    async (token) => {
      process.env[WMW_SPREADSHEET_ID_ENV] = 'sheet-id';
      await expect(pullWmwWorkbookTabs(token)).rejects.toThrow(WMW_NOT_SITE_ADMIN_REASON);
      expect(isSiteAdmin).toHaveBeenCalledWith(token);
      expect(resolveCredentials).not.toHaveBeenCalled();
    },
  );

  it('fails clearly for the Site Admin when spreadsheet ID or SA credentials are missing', async () => {
    delete process.env[WMW_SPREADSHEET_ID_ENV];
    clearWmwCredentialEnv();

    await expect(pullWmwWorkbookTabs('admin.jwt.token')).rejects.toThrow(
      WMW_WORKBOOK_NOT_CONFIGURED_REASON,
    );
    expect(resolveCredentials).toHaveBeenCalledTimes(1);
  });

  it('fails clearly for the Site Admin when only spreadsheet ID is set', async () => {
    process.env[WMW_SPREADSHEET_ID_ENV] = 'sheet-id-only';
    clearWmwCredentialEnv();

    await expect(pullWmwWorkbookTabs('admin.jwt.token')).rejects.toThrow(
      WMW_WORKBOOK_NOT_CONFIGURED_REASON,
    );
  });
});
