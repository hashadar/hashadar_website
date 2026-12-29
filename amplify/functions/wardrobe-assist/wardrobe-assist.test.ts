import { describe, expect, it } from 'vitest';
import { parseJob, replyJson } from './core';
import { fetchPublic, isPublicAddress, parseProduct, parsePublicUrl } from './link';

describe('job arguments', () => {
  it('accepts only image keys under items/', () => {
    expect(parseJob({ jobId: 'job-12345', task: 'tag', imageKey: 'items/a/photo.webp' }).ok).toBe(true);
    for (const imageKey of ['jobs/x.json', 'items/../x.webp', 'items/a/b/c.webp']) {
      expect(parseJob({ jobId: 'job-12345', task: 'tag', imageKey }).ok).toBe(false);
    }
    expect(parseJob({ jobId: '../x', task: 'tag' })).toMatchObject({ ok: false, jobId: null });
  });

  it('reads JSON out of a model reply', () => {
    expect(replyJson({ content: [{ type: 'text', text: 'Here: {"name":"Tee"} done' }] })).toEqual({ name: 'Tee' });
    expect(() => replyJson({ content: [] })).toThrow();
  });
});

describe('link fetching', () => {
  it('refuses private and unusual addresses', async () => {
    for (const address of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '172.20.0.1', '192.168.1.1', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
      expect(isPublicAddress(address), address).toBe(false);
    }
    expect(isPublicAddress('93.184.216.34')).toBe(true);
    for (const url of ['http://shop.example', 'https://localhost/', 'https://[::1]/', 'https://2130706433/', 'https://a:b@shop.example', 'https://shop.example:8443/']) {
      expect(() => parsePublicUrl(url), url).toThrow();
    }
    await expect(fetchPublic('https://169.254.169.254/latest')).rejects.toThrow('not allowed');
  });

  it('prefers product data and falls back to Open Graph', () => {
    const html = `<meta property="og:title" content="Shop &amp; Co"><meta property="og:image" content="/og.jpg">
      <script type="application/ld+json">{"@graph":[{"@type":"Product","name":"Merino crew","brand":{"name":"Acme"},"image":["https://cdn.example/a.jpg",{"url":"/b.jpg"}]}]}</script>`;
    expect(parseProduct(html, new URL('https://shop.example/p/1'))).toEqual({
      name: 'Merino crew',
      brand: 'Acme',
      images: ['https://cdn.example/a.jpg', 'https://shop.example/b.jpg', 'https://shop.example/og.jpg'],
    });
    expect(parseProduct('<meta content="Coat" property="og:title">', new URL('https://x.example'))).toMatchObject({
      name: 'Coat',
      images: [],
    });
  });
});
