import { describe, expect, it } from 'vitest';
import { siteContentImagePatterns } from './site-content-image-patterns';

const outputs = {
  storage: {
    aws_region: 'eu-west-2',
    buckets: [
      { name: 'jobOsBodies', bucket_name: 'amplify-other-bucket', aws_region: 'eu-west-2' },
      { name: 'siteContent', bucket_name: 'amplify-app-main-sitecontent1a2b3', aws_region: 'eu-west-2' },
    ],
  },
};

describe('siteContentImagePatterns', () => {
  it('allows only the siteContent bucket host, per key prefix', () => {
    const patterns = siteContentImagePatterns(outputs);
    expect(patterns.map((p) => p.pathname)).toEqual(['/portfolio/**', '/blog/**', '/home/**']);
    for (const p of patterns) {
      expect(p.protocol).toBe('https');
      expect(p.hostname).toBe('amplify-app-main-sitecontent1a2b3.s3.eu-west-2.amazonaws.com');
    }
  });

  it('never emits a wildcard host', () => {
    for (const p of siteContentImagePatterns(outputs)) {
      expect(p.hostname).not.toContain('*');
    }
  });

  it('fails closed without outputs or a siteContent bucket', () => {
    expect(siteContentImagePatterns(null)).toEqual([]);
    expect(siteContentImagePatterns({})).toEqual([]);
    expect(siteContentImagePatterns({ storage: { buckets: [] } })).toEqual([]);
  });

  it('rejects malformed bucket or region values', () => {
    const bad = (bucket_name: string, aws_region = 'eu-west-2') => ({
      storage: { buckets: [{ name: 'siteContent', bucket_name, aws_region }] },
    });
    expect(siteContentImagePatterns(bad('evil/../x'))).toEqual([]);
    expect(siteContentImagePatterns(bad('*'))).toEqual([]);
    expect(siteContentImagePatterns(bad('ok-bucket', 'eu-west-2.evil.com'))).toEqual([]);
  });
});
