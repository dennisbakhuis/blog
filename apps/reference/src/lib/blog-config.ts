/**
 * The reference site's blog config, every key spelled out with the kit's
 * default where this site keeps it. Client safe and free of post modules, so
 * the list page can import it without shipping the posts.
 */
import { PUBLIC_SITE_URL } from '$app/env/public';
import { createUrls, resolveConfig } from '@blog/kit/core';

export const blogConfig = resolveConfig({
  // Where the list lives (posts are `<base>/<slug>`) and where the feed is served. Defaults.
  base: '/blog',
  feedPath: '/feed.xml',
  siteName: 'Reference blog',
  // Public origin for the feed and JSON-LD; the E2E run sets PUBLIC_SITE_URL to its own port.
  siteUrl: PUBLIC_SITE_URL ?? 'http://localhost:5376',
  authorName: 'Sam Example',
  // Ends every page title: `<title> — Reference blog`.
  titleSuffix: 'Reference blog',
  // The feed's <language>. Default.
  language: 'en',
  // Kinds in display order; the first is the main kind (its posts go back to the whole list).
  kinds: [
    { kind: 'blog', label: 'Article', plural: 'Articles' },
    {
      kind: 'til',
      label: 'TIL',
      plural: 'TIL notes',
      // Page and feed titles read `TIL: …`.
      titlePrefix: 'TIL: ',
      // A list of only TIL notes leaves out summaries and reading times.
      compact: true,
      // Mixed lists put a small `TIL` badge before the title.
      badge: 'TIL',
    },
  ],
  copy: {
    title: 'Writing',
    kindTitles: { til: 'Today I learned' },
    // Plain text; the list page passes markup (an <abbr>) as its `lede` snippet instead.
    lede: 'Sample articles and short TIL notes for the kit.',
    pageTitle: 'Blog',
    description: 'Sample articles and TIL notes for @blog/kit.',
    feedTitle: 'Reference blog — writing',
    feedDescription: 'Sample posts for @blog/kit',
    backLabel: 'All writing',
    kindBackLabels: { til: 'All TIL notes' },
    // Interface strings; any left out keep the English defaults.
    ui: { latestTitle: 'Latest posts' },
  },
  // A filter entry for a tag once this many posts carry it. Default.
  minTagPosts: 2,
  // The author block under every post: one line and links (the feed link is always added).
  author: {
    bio: 'Sam writes sample posts to exercise the kit.',
    links: [{ label: 'Home', href: '/' }],
  },
  // Remembers whether the visitor pinned or hid the filter sidebar. Default.
  localStorageKey: 'blog-filters',
  // Posts on the home tile. Default.
  latestCount: 3,
});

export const blogUrls = createUrls(blogConfig);
