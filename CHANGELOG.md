# Changelog

## 0.5.0 — The years of a story, and optimised images (31 December 2026)

- Images: a relative Markdown image in a post becomes AVIF and WebP at 480, 800 and 1600 px
  (never enlarged), without metadata, with width, height, `sizes` and lazy loading, and a
  `<figure>` with caption when it stands alone. See "Images" in the README. The `images` option of
  `blogMarkdown` sets `widths` and `sizes`, or turns it off. The feed links these images with
  absolute URLs. New dependencies: `vite-imagetools` and `sharp`.
- **Breaking:** `blogMarkdown` fails the build on a Markdown image without alt text, and on a
  relative image that is missing or of another kind (SVG, GIF); relative images used to stay as
  written.
- `blogMarkdown` checks `date`, `updated` and `period`, so a wrong one fails `vite build`. Before,
  a wrong date only threw when the posts were loaded.
- Optional front matter `period`, the years a story is about (`"2019"` or `"2017–2026"`; a plain
  hyphen is shown as an en dash). The post page and the list show it in place of the publication
  date, and the list is ordered and grouped by its last year. The post's JSON-LD gets
  `temporalCoverage`. A wrong format or an end before the start fails the build naming the file.
  `date` stays the publication date and decides the order of the feed. New `ui` string `periodTo`.

## 0.4.0 — SvelteKit 3 and mdsvex 1 (27 December 2026)

No new features; the pages, the feed and the URLs stay the same.

- **Breaking:** needs SvelteKit 3, Svelte 5.57.1 or later and Vite 8 (now a peer). Developing the
  kit needs Node 26.9.
- **Breaking:** `blogMarkdown(options)` replaces `blogPreprocess(options)`. It returns Vite plugins
  and goes before `sveltekit()` in `vite.config.ts`; `BLOG_EXTENSIONS` goes to
  `sveltekit({ extensions })`. `BlogPreprocessOptions` is now `BlogMarkdownOptions`.
- **Breaking:** posts are read by mdsvex 1, which has its own Markdown dialect: `*bold*`,
  `_italic_`, `---` for an em dash. See "Writing posts" in the README and `@mdsvex/migrate`.
- **Breaking:** the `mdsvex` option takes mdsvex 1 options: `plugins` instead of `remarkPlugins`,
  `smart_punctuation` instead of `smartypants`.
- **Breaking:** `remarkCrosslinks(resolvers)` returns a function over the post's source instead of
  a remark plugin. `shikiHighlighter(theme)` returns an mdsvex 1 highlighter with a `plugin` that
  loads the grammars.
- Cross-links also work in table cells with custom text and inside typed HTML. An escaped
  `\[[dive:1]]` stays literal.
- Drafts are recognised with `True`, `TRUE`, a quoted key or spaces after the `---` too.
- The package has its runtime files in `dist/src` and its types in `dist/types`; the import paths
  are the same.

## 0.3.0 — Sea chart look (16 December 2026)

A new look to match dennisbakhuis.nl's "Sea chart" redesign: light reading pages, chart blue for
anything you can press, magenta only for "you are here". Mostly additive; the breaking points are
marked.

- Tokens: `--blog-color-accent2`, `-accent2-ink`, `-accent2-soft`, `--blog-color-border-control`,
  `--blog-color-code-bg` / `-code-text`, a named type scale (`--blog-text-micro` … `-display`)
  and rule widths (`--blog-rule-*`). Defaults are the Sea chart surface palette; each still falls
  back to the host's `--color-*`.
- No pills, mono or caps labels: tags are italic text with middots (links on the post page),
  dates and counts use the body font's tabular figures, the TIL badge is an italic label, buttons
  have a 2 px radius and a visible border. Functional text is 12 px or larger.
- **Breaking:** the default Shiki theme is `css-variables` (was `github-dark-default`). Code
  colours come from `--blog-code-foreground`, `--blog-code-background` and
  `--blog-code-token-*`, with defaults on `:root` and inside `.blog`. Pass a named theme to keep
  the old look.
- **Breaking:** nothing renders above the list heading: `.blog-kicker` is gone and `copy.kicker`
  is optional and unused. `ui.latestLink` defaults to "All writing"; the arrow is an SVG.
- Post end matter: newer/older links of the same kind (`neighbours()` in core,
  `loadPostNeighbours(blog, slug)` in `@blog/kit/server`, the optional `neighbours` prop on
  `PostPage` / `BlogPostPage`), an author block from the new `BlogConfig.author` (`bio`, `links`;
  the feed link is always added) and a link back to the list. New `ui` strings `writtenBy`,
  `postNav`, `newer`, `older`.
- Filters: on phones (800 px and narrower) they start collapsed behind one toggle with
  `aria-expanded`; focus moves into the panel and back. Without JavaScript the panel shows. A tag
  is offered only with `minTagPosts` (default 2) or more posts; the active one always shows.
  The current kind and tag carry `aria-current` and the magenta "you are here" mark.
- The count line keeps the kind's plural as configured ("3 posts · TIL").
- Summaries and post ledes render `` `inline code` `` (`inlineCodeHtml` in core escapes
  everything else).
- Prose: 68ch measure, 17 px / 1.65 body, `text-wrap: pretty`, Archivo headings with
  `text-wrap: balance`.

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
