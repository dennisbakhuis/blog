import { describe, expect, it } from 'vitest';
import { lazySources } from '../__fixtures__/posts.js';
import { createBlog } from './blog.js';
import { loadBlogPost } from './load.js';

describe('createBlog', () => {
  it('binds config, urls and posts, loading every module once', async () => {
    const { sources, loaded } = lazySources();
    const blog = createBlog({ config: { base: '/notes' }, sources });
    expect(blog.config.base).toBe('/notes');
    expect(blog.urls.post('a')).toBe('/notes/a');
    const posts = await blog.posts();
    expect(posts.find('first-article')?.path).toBe('/notes/first-article');
    expect(posts.find('unfinished')).toBeUndefined();
    expect(await blog.posts()).toBe(posts);
    expect(loaded).toHaveLength(5);
  });

  it('shows drafts when asked', async () => {
    const blog = createBlog({ sources: lazySources().sources, includeDrafts: true });
    expect((await blog.posts()).find('unfinished')).toBeDefined();
    expect(await blog.post('unfinished')).toMatchObject({ draft: true });
  });

  it('loads one post by slug and nothing else', async () => {
    const { sources, loaded } = lazySources();
    const blog = createBlog({ sources });
    expect((await blog.post('uv-scripts'))?.kind).toBe('til');
    expect(loaded).toEqual(['/src/content/til/uv-scripts.md']);
    expect(await blog.post('unfinished')).toBeUndefined();
    expect(await blog.post('nope')).toBeUndefined();
    expect(loaded).toHaveLength(2);
  });
});

describe('loadBlogPost', () => {
  const blog = createBlog({ config: { titleSuffix: 'Sam' }, sources: lazySources().sources });

  it('returns the post and its meta', async () => {
    const { post, meta } = await loadBlogPost(blog, 'uv-scripts');
    expect(post.slug).toBe('uv-scripts');
    expect(meta).toEqual({ title: 'TIL: uv runs scripts — Sam', description: 'Inline deps.' });
  });

  it('throws a 404 for an unknown slug or a draft', async () => {
    for (const slug of ['nope', 'unfinished'])
      await expect(loadBlogPost(blog, slug)).rejects.toMatchObject({
        status: 404,
        body: { message: 'Post not found' },
      });
  });
});
