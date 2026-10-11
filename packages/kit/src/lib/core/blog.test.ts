import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from './blog.js';
import { loadBlogPost } from './load.js';

describe('createBlog', () => {
  it('binds config, urls and posts', () => {
    const blog = createBlog({ config: { base: '/notes' }, sources });
    expect(blog.config.base).toBe('/notes');
    expect(blog.urls.post('a')).toBe('/notes/a');
    expect(blog.posts.find('first-article')?.path).toBe('/notes/first-article');
    expect(blog.posts.find('unfinished')).toBeUndefined();
    expect(createBlog({ sources, includeDrafts: true }).posts.find('unfinished')).toBeDefined();
  });
});

describe('loadBlogPost', () => {
  const blog = createBlog({ config: { titleSuffix: 'Sam' }, sources });

  it('returns the post and its meta', () => {
    const { post, meta } = loadBlogPost(blog, 'uv-scripts');
    expect(post.slug).toBe('uv-scripts');
    expect(meta).toEqual({ title: 'TIL: uv runs scripts — Sam', description: 'Inline deps.' });
  });

  it('throws a 404 for an unknown slug', () => {
    expect(() => loadBlogPost(blog, 'nope')).toThrow(
      expect.objectContaining({ status: 404, body: { message: 'Post not found' } }),
    );
  });
});
