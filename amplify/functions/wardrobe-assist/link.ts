/**
 * Fetching a pasted link safely and reading product details out of the page.
 * The function fetches arbitrary addresses, so only public https hosts are
 * allowed and every redirect hop is checked again.
 */
import { lookup as dnsLookup } from 'node:dns';
import { request } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';

export function isPublicAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (isIP(address) === 6) {
    // Only global unicast (2000::/3); this also rejects IPv4-mapped forms.
    return /^[23]/i.test(address);
  }
  return false;
}

export function parsePublicUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('That is not a web address.');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
    throw new Error('Only ordinary https links are allowed.');
  }
  if (isIP(host) ? !isPublicAddress(host) : !host.includes('.')) {
    throw new Error('That address is not allowed.');
  }
  return url;
}

/** Resolves a name and refuses private answers, at connect time. */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { all: true }, (error, addresses) => {
    if (error) return callback(error, '', 4);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new Error('That address is not allowed.'), '', 4);
    }
    if (options.all) return (callback as (e: null, a: typeof addresses) => void)(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

export type Fetched = { url: URL; contentType: string; body: Buffer };

function get(url: URL, maxBytes: number): Promise<Fetched | { redirect: string }> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        lookup: guardedLookup,
        signal: AbortSignal.timeout(10_000),
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; personal-wardrobe/1.0)',
          accept: 'text/html,image/webp,image/jpeg,image/png,*/*;q=0.5',
          'accept-language': 'en-GB,en;q=0.8',
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ redirect: res.headers.location });
        }
        if (status !== 200) {
          res.resume();
          return reject(new Error(`The shop refused the request (${status}).`));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) req.destroy(new Error('The page or picture is too large.'));
          else chunks.push(chunk);
        });
        res.on('end', () =>
          resolve({
            url,
            contentType: String(res.headers['content-type'] ?? '').split(';')[0].trim(),
            body: Buffer.concat(chunks),
          }),
        );
        res.on('error', reject);
      },
    );
    req.on('error', reject);
    req.end();
  });
}

export async function fetchPublic(value: string, maxBytes = 6_000_000): Promise<Fetched> {
  let url = parsePublicUrl(value);
  for (let hop = 0; hop < 5; hop++) {
    const result = await get(url, maxBytes);
    if (!('redirect' in result)) return result;
    url = parsePublicUrl(new URL(result.redirect, url).toString());
  }
  throw new Error('The link redirects too many times.');
}

export type Product = { name?: string; brand?: string; images: string[] };

const decodeEntities = (value: string) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

function imageUrls(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(imageUrls);
  if (value && typeof value === 'object') {
    const image = value as { url?: unknown; contentUrl?: unknown };
    return imageUrls(image.url ?? image.contentUrl);
  }
  return [];
}

function findProducts(node: unknown, depth = 0): Record<string, unknown>[] {
  if (depth > 6 || !node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((n) => findProducts(n, depth + 1));
  const record = node as Record<string, unknown>;
  const types = ([] as unknown[]).concat(record['@type'] ?? []);
  if (types.includes('Product') || types.includes('ProductGroup')) return [record];
  return Object.values(record).flatMap((n) => findProducts(n, depth + 1));
}

/** Product JSON-LD first, then Open Graph tags. */
export function parseProduct(html: string, base: URL): Product {
  const meta = (property: string) => {
    for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
      if (!new RegExp(`(property|name)=["']${property}["']`, 'i').test(tag)) continue;
      const content = tag.match(/content=("([^"]*)"|'([^']*)')/i);
      if (content) return decodeEntities(content[2] ?? content[3] ?? '');
    }
    return undefined;
  };

  const products: Record<string, unknown>[] = [];
  const scripts = html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const [, json] of scripts) {
    try {
      products.push(...findProducts(JSON.parse(json)));
    } catch {
      // A broken block on the page is not our problem; try the others.
    }
  }
  const product = products[0];
  const brand = product?.brand as { name?: unknown } | string | undefined;
  const brandName = typeof brand === 'string' ? brand : typeof brand?.name === 'string' ? brand.name : undefined;
  const name = typeof product?.name === 'string' ? product.name : meta('og:title');

  const images = [...imageUrls(product?.image), meta('og:image') ?? '']
    .filter(Boolean)
    .flatMap((image) => {
      try {
        return [new URL(decodeEntities(image), base).toString()];
      } catch {
        return [];
      }
    });

  return {
    name: name ? decodeEntities(name).trim() : undefined,
    brand: brandName ? decodeEntities(brandName).trim() : undefined,
    images: [...new Set(images)].slice(0, 6),
  };
}

export const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
