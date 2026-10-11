// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from '../core/blog.js';
import { escapeXml, feedResponse, feedXml } from './feed.js';

const blog = createBlog({
  config: {
    siteUrl: 'https://example.org',
    copy: { feedTitle: 'Sam & co — writing', feedDescription: 'Posts by <Sam>' },
  },
  sources,
});

describe('feed', () => {
  it('escapes XML text', () => {
    expect(escapeXml('a & <b>')).toBe('a &amp; &lt;b&gt;');
  });

  it('renders the RSS document', () => {
    expect(feedXml(blog)).toMatchSnapshot();
  });

  it('limits the number of items', () => {
    expect(feedXml(blog, { limit: 1 }).match(/<item>/g)).toHaveLength(1);
  });

  it('answers with cache headers', async () => {
    const response = feedResponse(blog);
    expect(response.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600');
    expect(await response.text()).toBe(feedXml(blog));
  });
});
