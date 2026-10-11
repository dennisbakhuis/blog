# Changelog

## 0.1.0 — first release (11 October 2026)

The blog of dennisbakhuis.nl, split out of the site into a kit any SvelteKit site can mount.

- `@blog/kit/core`: `BlogConfig`, `DEFAULT_CONFIG`, `resolveConfig`, `createUrls`,
  `createPosts` over the consumer's `import.meta.glob` modules, `createBlog`, `formatDate`,
  `formatLongDate`, `blogPageMeta`, `postMeta`, `articleLd`, `jsonLdScript`, `loadBlogPost`.
- `@blog/kit/config` (Node): `blogPreprocess` (mdsvex with Shiki and the cross-links),
  `BLOG_EXTENSIONS`, `remarkCrosslinks` with consumer resolvers per `[[kind:ref|text]]`,
  `shikiHighlighter`.
- `@blog/kit`: `BlogListPage`, `BlogPostPage`, `PostList`, `PostPage`.
- `@blog/kit/widgets`: `WritingTile`, `loadLatestWriting`.
- `@blog/kit/server`: `loadBlogList`, `feedResponse`/`feedXml`, `blogSitemapEntries`,
  `legacyKindRedirect`.
- `styles/tokens.css` (`--blog-*` over the host's tokens) and `styles/blog.css` (`.blog-*`
  utilities and post prose).
- `apps/reference` with four CC0 sample posts and a draft, Playwright and axe E2E.
