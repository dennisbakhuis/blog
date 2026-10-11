import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { DEFAULT_CONFIG, createUrls } from './config.js';
import { countTags, createPosts, isoDate, readingMinutes, slugOf } from './posts.js';

const urls = createUrls(DEFAULT_CONFIG);
const posts = createPosts({ sources, urls, kinds: DEFAULT_CONFIG.kinds });

describe('posts', () => {
  it('collects articles and TIL notes newest first, without drafts', () => {
    expect(posts.all.map((p) => p.slug)).toEqual([
      'uv-scripts',
      'elsewhere',
      'first-article',
      'no-meta',
    ]);
    expect(posts.ofKind('blog').length + posts.ofKind('til').length).toBe(posts.all.length);
    const dates = posts.all.map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('includes drafts when asked', () => {
    const withDrafts = createPosts({ sources, urls, includeDrafts: true });
    expect(withDrafts.all[0].slug).toBe('unfinished');
    expect(withDrafts.all[0].draft).toBe(true);
  });

  it('derives slug, path, dates and reading time from the module', () => {
    const post = posts.find('first-article')!;
    expect(post.kind).toBe('blog');
    expect(post.path).toBe('/blog/first-article');
    expect(post.date).toBe('2025-03-02');
    expect(post.readingMinutes).toBe(6);
    expect(posts.find('elsewhere')?.updated).toBe('2026-02-01');
    expect(posts.find('elsewhere')?.external).toBe('https://example.com/post');
    expect(posts.find('no-such-post')).toBeUndefined();
  });

  it('fills in a module without frontmatter', () => {
    const post = posts.find('no-meta')!;
    expect(post).toMatchObject({
      title: 'no-meta',
      date: '1970-01-01',
      tags: [],
      summary: '',
      draft: false,
      readingMinutes: 3,
    });
    expect(post.cover).toBeUndefined();
    expect(post.external).toBeUndefined();
  });

  it('filters by kind and tag', () => {
    expect(posts.filter('til', null).every((p) => p.kind === 'til')).toBe(true);
    expect(posts.filter(null, null)).toEqual(posts.all);
    expect(posts.filter(null, 'python').map((p) => p.slug)).toEqual([
      'uv-scripts',
      'first-article',
    ]);
    expect(posts.filter('blog', 'python').map((p) => p.slug)).toEqual(['first-article']);
  });

  it('recognises post kinds from the config, or from the sources', () => {
    expect(posts.isKind('blog')).toBe(true);
    expect(posts.isKind('til')).toBe(true);
    expect(posts.isKind('dive')).toBe(false);
    expect(posts.isKind(null)).toBe(false);
    expect(createPosts({ sources: { notes: {} }, urls }).isKind('notes')).toBe(true);
  });

  it('counts tags, most used first', () => {
    expect(countTags([{ tags: ['b', 'a'] }, { tags: ['a'] }])).toEqual([
      { tag: 'a', count: 2 },
      { tag: 'b', count: 1 },
    ]);
    expect(posts.tags(posts.all)[0]).toEqual({ tag: 'python', count: 2 });
  });

  it('returns the latest posts and their serialisable summaries', () => {
    expect(posts.latest(2)).toEqual(posts.all.slice(0, 2));
    const [summary] = posts.summaries(posts.latest(1));
    expect(Object.keys(summary)).toEqual([
      'path',
      'title',
      'date',
      'tags',
      'summary',
      'readingMinutes',
      'external',
      'kind',
    ]);
    expect(JSON.parse(JSON.stringify(summary))).toMatchObject({ path: '/blog/uv-scripts' });
  });
});

describe('post helpers', () => {
  it('normalises dates', () => {
    expect(isoDate(new Date('2024-02-03T00:00:00Z'))).toBe('2024-02-03');
    expect(isoDate('2024-02-03T12:00')).toBe('2024-02-03');
    expect(isoDate('')).toBeUndefined();
    expect(isoDate(42)).toBeUndefined();
  });

  it('reads slugs and reading time', () => {
    expect(slugOf('/src/content/blog/a-b.md')).toBe('a-b');
    expect(slugOf('plain')).toBe('plain');
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(660)).toBe(3);
    expect(readingMinutes(undefined)).toBe(3);
  });
});
