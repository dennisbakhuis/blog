/** The RSS 2.0 feed with every post's rendered HTML. */
import { render } from 'svelte/server';
import type { Blog } from '../core/blog.js';
import { prefixedTitle } from '../core/config.js';

/** Escape `&`, `<` and `>` for XML text. */
export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Escape for a double-quoted XML attribute. */
export function escapeXmlAttr(value: string): string {
  return escapeXml(value).replace(/"/g, '&quot;');
}

/** Wrap HTML in CDATA; a `]]>` inside is split over two sections. */
export function cdata(html: string): string {
  return `<![CDATA[${html.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
}

/** Image URLs a build writes relative to the page, made absolute for feed readers. */
export function absoluteImages(html: string, siteUrl: string): string {
  const absolute = (url: string) =>
    /^(?:\/(?!\/)|\.{1,2}\/)/.test(url) ? new URL(url, `${siteUrl}/`).href : url;
  return html.replace(/<(?:img|source)\b[^>]*>/g, (tag) =>
    tag.replace(
      /(\s(?:src|srcset)=")([^"]*)"/g,
      (_, name: string, value: string) =>
        `${name}${value
          .split(', ')
          .map((entry) => entry.replace(/^\S+/, absolute))
          .join(', ')}"`,
    ),
  );
}

export type FeedOptions = {
  /** How many posts, newest first; 30 by default. */
  limit?: number;
};

/** The feed document as a string. */
export async function feedXml(blog: Blog, { limit = 30 }: FeedOptions = {}): Promise<string> {
  const { config, urls } = blog;
  const posts = await blog.posts();
  const site = escapeXml(config.siteUrl);
  const items = posts
    .latest(limit)
    .map((post) => {
      const link = escapeXml(post.external ?? `${config.siteUrl}${post.path}`);
      const guid = escapeXml(`${config.siteUrl}${post.path}`);
      // The server render keeps Svelte's hydration comments (`<!--[-->`); feed
      // readers ignore them and dropping them would change every published item.
      const html = absoluteImages(render(post.component).body, config.siteUrl);
      // Posts carry a date only; 08:00 UTC is the fixed publication time the feed has always used.
      const pubDate = new Date(`${post.date}T08:00:00Z`).toUTCString();
      return `    <item>
      <title>${escapeXml(prefixedTitle(config, post))}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${guid}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(post.summary)}</description>
      <content:encoded>${cdata(html)}</content:encoded>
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
    <language>${escapeXml(config.language)}</language>
    <atom:link href="${escapeXmlAttr(`${config.siteUrl}${urls.feed()}`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

/** The feed as a `GET` response, cached for an hour. */
export async function feedResponse(blog: Blog, options: FeedOptions = {}): Promise<Response> {
  return new Response(await feedXml(blog, options), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
