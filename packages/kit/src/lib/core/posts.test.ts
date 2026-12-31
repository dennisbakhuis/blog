import { describe, expect, it } from 'vitest';
import { modules } from '../__fixtures__/posts.js';
import { DEFAULT_CONFIG, createUrls } from './config.js';
import {
  countTags,
  createPosts,
  isoDate,
  locate,
  neighbours,
  readingMinutes,
  slugOf,
  postYear,
  storyPeriod,
  toPost,
} from './posts.js';
import Body from '../__fixtures__/Body.svelte';

const urls = createUrls(DEFAULT_CONFIG);
const posts = createPosts({ modules, urls, kinds: DEFAULT_CONFIG.kinds });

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
    const withDrafts = createPosts({ modules, urls, includeDrafts: true });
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
    expect(posts.find('elsewhere')?.external).toBe('https://example.com/post?a=1&b=2');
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
    expect(createPosts({ modules: { notes: {} }, urls }).isKind('notes')).toBe(true);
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
      'period',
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
    expect(isoDate('2024-02-03')).toBe('2024-02-03');
    expect(isoDate('')).toBeUndefined();
    expect(isoDate(undefined)).toBeUndefined();
    expect(isoDate(null)).toBeUndefined();
  });

  it('rejects dates that are not YYYY-MM-DD, naming the file', () => {
    expect(() => isoDate('2024-02-03T12:00', 'a.md')).toThrow(/a\.md: dates must be YYYY-MM-DD/);
    expect(() => isoDate('3 Feb 2024')).toThrow(/YYYY-MM-DD/);
    expect(() => isoDate('2024-13-45')).toThrow(/YYYY-MM-DD/);
    expect(() => isoDate(new Date('nope'))).toThrow(/YYYY-MM-DD/);
    expect(() => isoDate(42)).toThrow(/YYYY-MM-DD/);
    const module = { default: Body, metadata: { title: 'T', date: '2024-2-3' } };
    expect(() => toPost('blog', '/c/blog/typo.md', module, urls)).toThrow(/\/c\/blog\/typo\.md/);
  });

  it('keeps the calendar date of an unquoted YAML date', () => {
    expect(isoDate(new Date(Date.UTC(2024, 0, 31)))).toBe('2024-01-31');
    expect(isoDate('2024-01-31T00:00:00.000Z')).toBe('2024-01-31');
    expect(() => isoDate('2024-01-31T10:00:00.000Z')).toThrow(/YYYY-MM-DD/);
  });

  it('reads a period as a year or a range with an en dash', () => {
    expect(storyPeriod('2019')).toBe('2019');
    expect(storyPeriod(2019)).toBe('2019');
    expect(storyPeriod('2017–2026')).toBe('2017–2026');
    expect(storyPeriod('2017-2026')).toBe('2017–2026');
    expect(storyPeriod('2019-2019')).toBe('2019–2019');
    expect(storyPeriod('')).toBeUndefined();
    expect(storyPeriod(undefined)).toBeUndefined();
    expect(storyPeriod(null)).toBeUndefined();
  });

  it('rejects a wrong period, naming the file', () => {
    expect(() => storyPeriod('2017 - 2026', 'a.md')).toThrow(/a\.md: period must be YYYY/);
    expect(() => storyPeriod('17-26')).toThrow(/period must be/);
    expect(() => storyPeriod('2017—2026')).toThrow(/period must be/);
    expect(() => storyPeriod('2017–')).toThrow(/period must be/);
    expect(() => storyPeriod(['2019'])).toThrow(/period must be/);
    expect(() => storyPeriod('2026-2017', 'a.md')).toThrow(/a\.md: period ends before it starts/);
    const module = { default: Body, metadata: { title: 'T', period: 'long ago' } };
    expect(() => toPost('blog', '/c/blog/typo.md', module, urls)).toThrow(/\/c\/blog\/typo\.md/);
  });

  it('lists by the last year of the period, and keeps the feed by date', () => {
    const at = (date: string, period?: string) => ({
      default: Body,
      metadata: { title: 'T', date, period },
    });
    const made = createPosts({
      modules: {
        blog: {
          'old-story.md': at('2026-12-31', '2004-2005'),
          'long-story.md': at('2026-12-30', '2017-2026'),
          'plain.md': at('2022-05-01'),
        },
      },
      urls,
    });
    expect(made.all.map((p) => p.slug)).toEqual(['long-story', 'plain', 'old-story']);
    expect(made.all.map(postYear)).toEqual(['2026', '2022', '2005']);
    expect(made.latest(1)[0].slug).toBe('old-story');
  });

  it('carries the period to the post and its summary, leaving the date alone', () => {
    const module = { default: Body, metadata: { date: '2026-05-04', period: '2017-2026' } };
    const post = toPost('blog', '/c/blog/a.md', module, urls);
    expect(post).toMatchObject({ date: '2026-05-04', period: '2017–2026' });
    expect(posts.summaries([post])[0].period).toBe('2017–2026');
  });

  it('de-duplicates tags', () => {
    expect(posts.find('first-article')?.tags).toEqual(['python', 'data']);
  });

  it('finds a source by slug', () => {
    const sources = { blog: { '/x/a.md': async () => ({}) } };
    expect(locate(sources, 'a')).toMatchObject({ kind: 'blog', path: '/x/a.md' });
    expect(locate(sources, 'b')).toBeUndefined();
  });

  it('reads slugs and reading time', () => {
    expect(slugOf('/src/content/blog/a-b.md')).toBe('a-b');
    expect(slugOf('plain')).toBe('plain');
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(660)).toBe(3);
    expect(readingMinutes(undefined)).toBe(3);
  });
});

describe('neighbours', () => {
  it('finds the newer and older post of the same kind', () => {
    expect(neighbours(posts.all, 'uv-scripts')).toEqual({
      newer: undefined,
      older: { path: '/blog/no-meta', title: 'no-meta', kind: 'til' },
    });
    expect(neighbours(posts.all, 'no-meta').newer?.path).toBe('/blog/uv-scripts');
  });

  it('skips posts published elsewhere and ignores unknown slugs', () => {
    expect(neighbours(posts.all, 'first-article')).toEqual({ newer: undefined, older: undefined });
    expect(neighbours(posts.all, 'nope')).toEqual({});
  });
});
