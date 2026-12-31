// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { sources } from '../__fixtures__/posts.js';
import { createBlog } from '../core/blog.js';
import { absoluteImages, cdata, escapeXml, escapeXmlAttr, feedResponse, feedXml } from './feed.js';

const blog = createBlog({
  config: {
    siteUrl: 'https://example.org',
    copy: { feedTitle: 'Sam & co — writing', feedDescription: 'Posts by <Sam>' },
  },
  sources,
});

describe('feed', () => {
  it('escapes XML text and attributes', () => {
    expect(escapeXml('a & <b> "c"')).toBe('a &amp; &lt;b&gt; "c"');
    expect(escapeXmlAttr('a & "c"')).toBe('a &amp; &quot;c&quot;');
  });

  it('splits a CDATA terminator inside the HTML', () => {
    expect(cdata('<p>a]]>b</p>')).toBe('<![CDATA[<p>a]]]]><![CDATA[>b</p>]]>');
  });

  it('makes the image URLs of a build absolute', () => {
    const html =
      '<source srcset="./_app/a.avif 480w, /_app/b.avif 800w"/><img src="../_app/c.webp" alt="/x"/>' +
      '<img src="https://other.org/d.png"><img src="//cdn.org/e.png"><a href="/f">/g</a>';
    expect(absoluteImages(html, 'https://example.org')).toBe(
      '<source srcset="https://example.org/_app/a.avif 480w, https://example.org/_app/b.avif 800w"/>' +
        '<img src="https://example.org/_app/c.webp" alt="/x"/>' +
        '<img src="https://other.org/d.png"><img src="//cdn.org/e.png"><a href="/f">/g</a>',
    );
  });

  it('renders the RSS document', async () => {
    const xml = await feedXml(blog);
    expect(xml).toContain('<link>https://example.com/post?a=1&amp;b=2</link>');
    expect(xml).toContain('A literal ]]]]><![CDATA[> inside the body.');
    expect(xml.match(/<category>python<\/category>/g)).toHaveLength(2);
    expect(xml).toMatchSnapshot();
  });

  it('escapes the site URL and language', async () => {
    const odd = createBlog({
      config: { siteUrl: 'https://x.org/?a&b"', language: 'en<' },
      sources,
    });
    const xml = await feedXml(odd, { limit: 1 });
    expect(xml).toContain('<link>https://x.org/?a&amp;b"</link>');
    expect(xml).toContain('<language>en&lt;</language>');
    expect(xml).toContain('href="https://x.org/?a&amp;b&quot;/feed.xml"');
  });

  it('limits the number of items', async () => {
    expect((await feedXml(blog, { limit: 1 })).match(/<item>/g)).toHaveLength(1);
  });

  it('answers with cache headers', async () => {
    const response = await feedResponse(blog);
    expect(response.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=3600');
    expect(await response.text()).toBe(await feedXml(blog));
  });
});
