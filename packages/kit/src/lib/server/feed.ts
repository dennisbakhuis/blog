/** The RSS 2.0 feed with every post's rendered HTML. */
import { render } from 'svelte/server';
import type { Blog } from '../core/blog.js';
import { prefixedTitle } from '../core/config.js';

/** Escape `&`, `<` and `>` for XML text. */
export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export type FeedOptions = {
  /** How many posts, newest first; 30 by default. */
  limit?: number;
};

/** The feed document as a string. */
export function feedXml(blog: Blog, { limit = 30 }: FeedOptions = {}): string {
  const { config, urls } = blog;
  const site = config.siteUrl;
  const items = blog.posts
    .latest(limit)
    .map((post) => {
      const url = post.external ?? `${site}${post.path}`;
      const html = render(post.component).body;
      return `    <item>
      <title>${escapeXml(prefixedTitle(config, post))}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${site}${post.path}</guid>
      <pubDate>${new Date(`${post.date}T08:00:00Z`).toUTCString()}</pubDate>
      <description>${escapeXml(post.summary)}</description>
      <content:encoded><![CDATA[${html}]]></content:encoded>
      ${post.tags.map((t) => `<category>${escapeXml(t)}</category>`).join('')}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(config.copy.feedTitle)}</title>
    <link>${site}</link>
    <description>${escapeXml(config.copy.feedDescription)}</description>
    <language>${config.language}</language>
    <atom:link href="${site}${urls.feed()}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

/** The feed as a `GET` response, cached for an hour. */
export function feedResponse(blog: Blog, options: FeedOptions = {}): Response {
  return new Response(feedXml(blog, options), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
