# `@blog/kit` API

The kit renders a blog inside an existing SvelteKit 2 / Svelte 5 site from markdown files the
site keeps itself. `apps/reference` is a complete, minimal example of everything below.

## Entry points

| Import                                 | What                                                                  |
| -------------------------------------- | --------------------------------------------------------------------- |
| `@blog/kit`                            | `BlogListPage`, `BlogPostPage`, `PostList`, `PostPage`, `KIT_VERSION`  |
| `@blog/kit/core`                       | Config and URLs, posts, dates, SEO, `loadBlogPost`; client safe       |
| `@blog/kit/config`                     | `blogPreprocess`, `BLOG_EXTENSIONS`, cross-links, Shiki; Node only    |
| `@blog/kit/server`                     | `loadBlogList`, `feedResponse`, `blogSitemapEntries`, redirects       |
| `@blog/kit/widgets`                    | `WritingTile`, `loadLatestWriting`                                     |
| `@blog/kit/styles/{tokens,blog}.css`   | Theme tokens and the `.blog-*` classes                                 |

`KIT_VERSION` is exported from `@blog/kit`, `./core` and `./server`.

## `@blog/kit/core`

### Config

```ts
type PostKindDef = {
  kind: string; // the `sources` key and the `?kind=` value
  label: string; // singular, on the home tile
  plural: string; // in the kind filter and the count line
  titlePrefix?: string; // page titles and feed, e.g. 'TIL: '
  compact?: boolean; // a list of only this kind hides summaries and reading time
  badge?: string; // small badge before the title in mixed lists
};

type BlogCopy = {
  kicker: string; title: string; kindTitles?: Record<string, string>;
  lede: string; // trusted HTML
  pageTitle: string; description: string; // the list page's meta
  feedTitle: string; feedDescription: string;
  backLabel: string; kindBackLabels?: Record<string, string>;
};

type BlogConfig = {
  base: string; feedPath: string; siteName: string; siteUrl: string; authorName: string;
  titleSuffix: string; language: string; kinds: PostKindDef[]; copy: BlogCopy;
  localStorageKey: string; latestCount: number;
};
```

- `DEFAULT_CONFIG`, `DEFAULT_KINDS`, `DEFAULT_COPY`: neutral defaults (`/blog`, `/feed.xml`,
  articles and TIL notes).
- `resolveConfig(input?: BlogConfigInput): BlogConfig`: a partial config over the defaults;
  `copy` merges key by key.
- `createUrls(config) → { base, list({ kind?, tag? }), post(slug), feed() }`. `list` puts
  `kind` before `tag` and encodes the tag: `/blog`, `/blog?kind=til`, `/blog?tag=x`,
  `/blog?kind=til&tag=x`.
- `kindDef(config, kind)`, `listTitle(config, kind)`, `prefixedTitle(config, post)`.

### Posts

- `createPosts({ sources, urls, includeDrafts?, kinds? }) → Posts` where `sources` is
  `Record<kind, Record<path, PostModule>>`, i.e. one `import.meta.glob(..., { eager: true })`
  result per kind. `PostModule = { default: Component; metadata?: Record<string, unknown> }`.
- `Posts`: `all` (newest first), `ofKind(kind)`, `find(slug)`, `filter(kind, tag)`,
  `tags(posts)` (most used first, then by name), `latest(n)`, `isKind(value)`,
  `summaries(posts)` (the serialisable `PostSummary` the list shows).
- A post: frontmatter (`title`, `date`, `updated?`, `tags`, `summary`, `draft?`, `cover?`,
  `external?`) plus `slug` (file name), `kind`, `path` (`urls.post(slug)`), `readingMinutes`
  (`words / 220`, rounded, at least 1; 600 words when missing) and `component`. Dates are ISO
  `YYYY-MM-DD` whether YAML gave a string or a date. Drafts are left out unless
  `includeDrafts`.
- `createBlog({ config?, sources, includeDrafts? }) → { config, urls, posts }`.

### Dates and SEO

- `formatDate(iso)` → `9 Oct 2026` (`—` when empty), `formatLongDate(iso)` →
  `Friday, 9 October 2026`.
- `blogPageMeta(config)` → `{ title: '<pageTitle> — <titleSuffix>', description }`.
- `postMeta(config, post)` → `{ title: '<titlePrefix><title> — <titleSuffix>', description: summary }`.
- `articleLd(config, post)`: schema.org `Article`; `jsonLdScript(data)`: the `<script>` tag,
  `<` escaped.
- `loadBlogPost(blog, slug) → { post, meta }`; throws SvelteKit's 404 for an unknown slug. Safe in
  a universal `+page.ts`, so the post component renders on the server and in the browser.

## `@blog/kit/config` (Node only)

- `blogPreprocess({ crosslinks?, shikiTheme?, mdsvex? })`: the mdsvex preprocessor for
  `svelte.config.js`. `mdsvex` options are spread over the kit's; its `remarkPlugins` run after
  the cross-links.
- `BLOG_EXTENSIONS = ['.md']`.
- `remarkCrosslinks(resolvers)`: `[[kind:ref]]` and `[[kind:ref|text]]` become links. A
  resolver is `(ref, text) => { href, text? } | null`; the link text is the custom text, else
  the resolver's text, else `prettifySlug(ref)`. Kinds without a resolver and refs a resolver
  rejects stay literal; code spans and existing links are left alone. Refs match
  `[a-z0-9-]+`, case-insensitive.
- `splitShortcodes(value, resolvers)`, `resolveShortcode(resolvers, kind, ref, text)`,
  `prettifySlug(slug)`.
- `shikiHighlighter(theme = 'github-dark-default')`: the mdsvex highlighter; unknown languages
  render as plain text; output is escaped for Svelte.

## `@blog/kit/server`

- `loadBlogList(blog, url) → BlogListData` (`{ posts, tags, tag, kind }`, serialisable) from
  `?kind=` and `?tag=`; an unknown kind means all.
- `feedXml(blog, { limit = 30 })` and `feedResponse(blog, options)`: RSS 2.0 with each post's
  server-rendered HTML in `content:encoded`, `application/rss+xml; charset=utf-8`, cached for
  an hour.
- `blogSitemapEntries(blog) → { path, priority: '0.7' }[]` for every post on the site
  (external posts left out). The site writes the sitemap itself.
- `legacyKindRedirect(blog, kind, url)`: a 301 to `urls.list({ kind, tag })`, for sites that
  used to keep a kind under its own path.

## Components (`@blog/kit`)

| Component      | Props                                                                         |
| -------------- | ----------------------------------------------------------------------------- |
| `BlogListPage` | `data: BlogListData`, `config`, `urls?`                                        |
| `BlogPostPage` | `post`, `config`, `urls?`, `tagHref?: (tag, backHref) => string`              |
| `PostList`     | `posts`, `compact?`, `kinds?`; render inside a `.blog` element                |
| `PostPage`     | `post`, `backHref`, `backLabel`, `jsonLd?`, `tagHref?: (tag) => string`        |

`BlogPostPage` sends posts of the first kind back to `urls.list()` with `copy.backLabel` and
other kinds to `urls.list({ kind })` with `copy.kindBackLabels[kind]`; tags link to the same
list filtered by the tag unless `tagHref` says otherwise. The list's sidebar shows while the
page is near the top, slides away while reading, and its Hide / Filters buttons pin it, stored
under `config.localStorageKey`.

The page components' outermost element carries the `blog` class, the scope of the tokens.

## Widgets (`@blog/kit/widgets`)

- `loadLatestWriting(blog, n = config.latestCount)` → `{ slug, kind, path, title, date, tags,
  summary }[]` for a server load.
- `<WritingTile posts title? href? linkLabel? kindLabel? />`.

## Routes in a consumer

```ts
// src/routes/blog/+page.server.ts
import { loadBlogList } from '@blog/kit/server';
import { blog } from '$lib/blog';
export const load = ({ url }) => loadBlogList(blog, url);

// src/routes/blog/[slug]/+page.ts
import { loadBlogPost } from '@blog/kit/core';
import { blog } from '$lib/blog';
export const load = ({ params }) => loadBlogPost(blog, params.slug);

// src/routes/feed.xml/+server.ts
import { feedResponse } from '@blog/kit/server';
import { blog } from '$lib/blog';
export const GET = () => feedResponse(blog);
```

```svelte
<!-- src/routes/blog/+page.svelte -->
<script lang="ts">
  import { BlogListPage } from '@blog/kit';
  import { blogConfig, blogUrls } from '$lib/blog-config';
  let { data } = $props();
</script>

<BlogListPage {data} config={blogConfig} urls={blogUrls} />

<!-- src/routes/blog/[slug]/+page.svelte -->
<BlogPostPage post={data.post} config={blogConfig} urls={blogUrls} />
```

Keep the list page's imports free of `$lib/blog` (the module with the globs): the list is a
server load, so the browser never downloads the post components for it.

## Theming

See the host contract in the [README](../README.md#host-contract). Override any `--blog-*`
token on `.blog`, or your own `--color-*` names, and the kit follows.
