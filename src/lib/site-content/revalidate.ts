'use server';

import { revalidatePath } from 'next/cache';
import { isSiteAdmin } from '@/lib/site-admin';

/**
 * Invalidate public surfaces that read Site Content. Server Actions are public
 * POST endpoints, so only the Site Admin's verified Cognito ID token may trigger
 * regeneration (anyone else would burn SSR compute and S3 reads).
 */
export async function revalidateSiteContent(
  idToken: unknown,
): Promise<{ ok: boolean }> {
  if (!(await isSiteAdmin(idToken))) return { ok: false };
  revalidatePath('/');
  revalidatePath('/blog');
  revalidatePath('/portfolio');
  revalidatePath('/blog', 'layout');
  return { ok: true };
}
