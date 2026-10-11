import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from '../core/blog.js';
import { loadBlogList } from './list.js';
import { legacyKindRedirect } from './redirect.js';
import { blogSitemapEntries } from './sitemap.js';

const blog = createBlog({ sources });
const list = (query: string) => loadBlogList(blog, new URL(`https://example.org/blog${query}`));
const all = async () => (await blog.posts()).all;

describe('loadBlogList', () => {
  it('lists everything with all tags', async () => {
    const data = await list('');
    expect(data.kind).toBeNull();
    expect(data.tag).toBeNull();
    expect(data.posts.map((p) => p.path)).toEqual((await all()).map((p) => p.path));
    expect(data.tags[0]).toEqual({ tag: 'python', count: 2 });
    expect(JSON.parse(JSON.stringify(data)).posts[0]).not.toHaveProperty('component');
  });

  it('filters by kind and tag, counting the tags of the kind', async () => {
    const data = await list('?kind=til&tag=uv');
    expect(data.kind).toBe('til');
    expect(data.tag).toBe('uv');
    expect(data.posts.map((p) => p.path)).toEqual(['/blog/uv-scripts']);
    expect(data.tags.map((t) => t.tag)).toEqual(['python', 'uv']);
  });

  it('ignores an unknown kind', async () => {
    expect((await list('?kind=dive')).kind).toBeNull();
  });
});

describe('blogSitemapEntries', () => {
  it('lists hosted posts at 0.7', async () => {
    expect(await blogSitemapEntries(blog)).toEqual([
      { path: '/blog/uv-scripts', priority: '0.7' },
      { path: '/blog/first-article', priority: '0.7' },
      { path: '/blog/no-meta', priority: '0.7' },
    ]);
  });
});

describe('legacyKindRedirect', () => {
  function thrown(fn: () => unknown): unknown {
    try {
      fn();
    } catch (e) {
      return e;
    }
    throw new Error('did not throw');
  }

  it('sends the old kind path to the filtered list, keeping the tag', () => {
    expect(thrown(() => legacyKindRedirect(blog, 'til', new URL('https://x/til')))).toMatchObject({
      status: 301,
      location: '/blog?kind=til',
    });
    expect(
      thrown(() => legacyKindRedirect(blog, 'til', new URL('https://x/til?tag=a b'))),
    ).toMatchObject({ status: 301, location: '/blog?kind=til&tag=a%20b' });
  });
});
