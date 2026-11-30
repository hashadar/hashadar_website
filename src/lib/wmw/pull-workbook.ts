/**
 * Site Admin gate for the Workbook pull (issue #312). The Server Action in
 * `pull-workbook-action.ts` is a public POST endpoint, so it checks the
 * caller's Cognito ID token before it resolves credentials or calls Sheets.
 */

import type { WmwWorkbookRaw } from '@/lib/wmw/types';

/** Thrown when the caller is not the signed-in Site Admin. */
export const WMW_NOT_SITE_ADMIN_REASON =
  'Sign in as the Site Admin to refresh the Workbook.';

export type PullWorkbookDeps = {
  isSiteAdmin: (token: unknown) => Promise<boolean>;
  /** Resolves credentials and pulls the tabs; only called for the Site Admin. */
  pullTabs: () => Promise<WmwWorkbookRaw>;
};

export async function pullWorkbookAsSiteAdmin(
  deps: PullWorkbookDeps,
  idToken: unknown,
): Promise<WmwWorkbookRaw> {
  if (!(await deps.isSiteAdmin(idToken))) {
    throw new Error(WMW_NOT_SITE_ADMIN_REASON);
  }
  return deps.pullTabs();
}
