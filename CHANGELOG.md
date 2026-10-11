# Changelog

## 0.2.0 — lazy post modules and review fixes (11 October 2026)

Breaking: the sources contract and the loaders.

- `sources` are lazy loaders (`import.meta.glob('/src/content/blog/*.md')`), not eager modules.
  Each post is its own chunk; `loadBlogPost` is async and loads only the requested module.
  `blog.posts()` (all posts, loaded once) and `blog.post(slug)` replace the `posts` object;
  `loadBlogList`, `feedXml`, `feedResponse`, `blogSitemapEntries` and `loadLatestWriting` are
  async. `createPosts` takes loaded `modules`.
- `blogPreprocess` replaces drafts by an empty module in production builds (`stripDrafts`).
- The hidden filter sidebar is `inert`, so its links leave the tab order.
- Feed: `]]>` inside a post no longer breaks the CDATA section; links, guids, the language and
  the self link are escaped.
- Dates must be `YYYY-MM-DD` (or an unquoted YAML date); anything else throws naming the file.
  Duplicate tags are dropped.
- `copy.lede` is plain text; `BlogListPage` takes a `lede` snippet for markup. Every interface
  string lives in `copy.ui`.
- `WritingTile` and `PostList` take the `config`; `kindLabel(config, kind)` in core. Tag links
  of non-main kinds keep the kind filter (`/blog?kind=til&tag=x`).
- `urls.list` encodes the kind and `urls.post` the slug.
- External list entries drop `rel="noopener"`; the `↗` and `←` glyphs are hidden from screen
  readers.
- `blog.css` utilities are scoped under `:where(.blog)`; `--blog-tag-color` is gone.
- Explicit export lists for `core`, `config` and `server`; `NOTICE` ships in the package.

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
