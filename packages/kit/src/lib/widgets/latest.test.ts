import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from '../core/blog.js';
import { loadLatestWriting } from './latest.js';

describe('loadLatestWriting', () => {
  const blog = createBlog({ config: { latestCount: 2 }, sources });

  it('returns the newest posts as plain objects', () => {
    const items = loadLatestWriting(blog);
    expect(items.map((p) => p.slug)).toEqual(['uv-scripts', 'elsewhere']);
    expect(Object.keys(items[0])).toEqual([
      'slug',
      'kind',
      'path',
      'title',
      'date',
      'tags',
      'summary',
    ]);
    expect(loadLatestWriting(blog, 1)).toHaveLength(1);
  });
});
