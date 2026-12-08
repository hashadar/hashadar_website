import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * `images.remotePatterns` for next/image, derived from this deployment's
 * `amplify_outputs.json` so `/_next/image` only optimises Site Content from the
 * siteContent bucket (never an arbitrary S3 bucket or CloudFront site).
 *
 * Plain Node, no `server-only`: it runs from `next.config.ts` at build time.
 * Without outputs (CI, marketing-only local) it returns no patterns, so remote
 * optimisation fails closed rather than falling back to a wildcard.
 */

export type SiteContentImagePattern = {
  protocol: 'https';
  hostname: string;
  pathname: string;
};

/** Public key prefixes of the siteContent bucket (see amplify/storage/resource.ts). */
const SITE_CONTENT_PREFIXES = ['portfolio', 'blog', 'home'] as const;

const SITE_CONTENT_BUCKET_NAME = 'siteContent';

type BucketEntry = { name?: unknown; bucket_name?: unknown; aws_region?: unknown };

export function siteContentImagePatterns(
  outputs: unknown,
): SiteContentImagePattern[] {
  if (!outputs || typeof outputs !== 'object') return [];
  const storage = (outputs as { storage?: unknown }).storage as
    | { aws_region?: unknown; buckets?: unknown }
    | undefined;
  const buckets = Array.isArray(storage?.buckets)
    ? (storage.buckets as BucketEntry[])
    : [];
  const bucket = buckets.find((b) => b?.name === SITE_CONTENT_BUCKET_NAME);
  const bucketName = bucket?.bucket_name;
  const region = bucket?.aws_region ?? storage?.aws_region;
  if (
    typeof bucketName !== 'string' ||
    typeof region !== 'string' ||
    !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucketName) ||
    !/^[a-z]{2}(-[a-z]+)+-\d$/.test(region)
  ) {
    return [];
  }
  const hostname = `${bucketName}.s3.${region}.amazonaws.com`;
  return SITE_CONTENT_PREFIXES.map((prefix) => ({
    protocol: 'https' as const,
    hostname,
    pathname: `/${prefix}/**`,
  }));
}

export function readSiteContentImagePatterns(
  outputsPath: string = path.join(process.cwd(), 'amplify_outputs.json'),
): SiteContentImagePattern[] {
  if (!existsSync(outputsPath)) return [];
  try {
    return siteContentImagePatterns(JSON.parse(readFileSync(outputsPath, 'utf8')));
  } catch {
    return [];
  }
}
