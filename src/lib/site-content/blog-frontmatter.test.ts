import { describe, expect, it } from 'vitest';
import { frontmatterFromMarkdown } from './blog';

describe('frontmatterFromMarkdown', () => {
  it('parses YAML frontmatter, including unquoted dates and tags', () => {
    const fm = frontmatterFromMarkdown(
      [
        '---',
        'title: "Hello: world"',
        'date: 2026-03-04',
        'excerpt: Short one',
        'category: Notes',
        'tags: [a, b]',
        'author: HD',
        'ai-generated-content: true',
        '---',
        '',
        'Body',
      ].join('\n'),
    );
    expect(fm).toEqual({
      title: 'Hello: world',
      date: '2026-03-04',
      excerpt: 'Short one',
      category: 'Notes',
      tags: ['a', 'b'],
      image: '',
      author: 'HD',
      aiGeneratedContent: true,
    });
  });

  it('returns empty fields when there is no frontmatter', () => {
    expect(frontmatterFromMarkdown('just text').title).toBe('');
  });
});
