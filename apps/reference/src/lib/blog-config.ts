/**
 * The reference site's blog config. Client safe and free of post modules, so
 * the list page can import it without shipping the posts.
 */
import { createUrls, resolveConfig } from '@blog/kit/core';

export const blogConfig = resolveConfig({
  siteName: 'Reference blog',
  siteUrl: 'http://localhost:4376',
  authorName: 'Sam Example',
  titleSuffix: 'Reference blog',
  copy: {
    lede: 'Sample articles and short <abbr title="Today I learned">TIL</abbr> notes for the kit.',
    description: 'Sample articles and TIL notes for @blog/kit.',
    feedTitle: 'Reference blog — writing',
    feedDescription: 'Sample posts for @blog/kit',
  },
});

export const blogUrls = createUrls(blogConfig);
