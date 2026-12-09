import { describe, expect, it } from 'vitest';
import { metadata } from '@/app/labs/wmw/analysis/page';
import { site, wmw } from '@/data';

describe('WMW Analysis page metadata', () => {
  it('is noindex like the rest of the lab', () => {
    expect(metadata).toMatchObject({
      title: `${wmw.analysis.heading} - ${site.metadata.author}`,
      robots: { index: false, follow: false },
    });
  });
});
