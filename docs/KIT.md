# `@blog/kit` API

The kit renders a blog inside an existing SvelteKit 3 / Svelte 5 site from markdown files the
site keeps itself. `apps/reference` is a complete, minimal example of everything below.

## Entry points

| Import                               | What                                                                  |
| ------------------------------------ | --------------------------------------------------------------------- |
| `@blog/kit`                          | `BlogListPage`, `BlogPostPage`, `PostList`, `PostPage`, `KIT_VERSION` |
| `@blog/kit/core`                     | Config and URLs, posts, dates, SEO, `loadBlogPost`; client safe       |
| `@blog/kit/config`                   | `blogMarkdown`, `BLOG_EXTENSIONS`, cross-links, Shiki; Node only      |
| `@blog/kit/server`                   | `loadBlogList`, `feedResponse`, `blogSitemapEntries`, redirects       |
| `@blog/kit/widgets`                  | `WritingTile`, `loadLatestWriting`                                    |
| `@blog/kit/styles/{tokens,blog}.css` | Theme tokens and the `.blog-*` classes                                |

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
  kicker: string;
  title: string;
  kindTitles?: Record<string, string>;
  lede: string; // plain text; BlogListPage's `lede` snippet replaces it with markup
  pageTitle: string; // the list page's <title> before the suffix
  description: string; // the list page's meta description
  feedTitle: string;
  feedDescription: string;
  backLabel: string;
  kindBackLabels?: Record<string, string>;
  ui: BlogUiCopy; // interface strings, see DEFAULT_UI
};

type BlogConfig = {
  base: string;
  feedPath: string;
  siteName: string;
  siteUrl: string;
  authorName: string;
  titleSuffix: string;
  language: string;
  kinds: PostKindDef[];
  copy: BlogCopy;
  localStorageKey: string;
  latestCount: number;
};
```

- `DEFAULT_CONFIG`, `DEFAULT_KINDS`, `DEFAULT_COPY`, `DEFAULT_UI`: neutral defaults (`/blog`,
  `/feed.xml`, articles and TIL notes, English interface strings).
- `resolveConfig(input?: BlogConfigInput): BlogConfig`: a partial config over the defaults;
  `copy` and `copy.ui` merge key by key.
- `createUrls(config) → { base, list({ kind?, tag? }), post(slug), feed() }`. `list` puts
  `kind` before `tag` and encodes both; `post` encodes the slug: `/blog`, `/blog?kind=til`,
  `/blog?tag=x`, `/blog?kind=til&tag=x`.
- `kindDef(config, kind)`, `kindLabel(config, kind)`, `listTitle(config, kind)`,
  `prefixedTitle(config, post)`.

### Posts

- `createBlog({ config?, sources, includeDrafts? }) → Blog` where `sources` is
  `Record<kind, Record<path, () => Promise<module>>>`, one lazy `import.meta.glob(...)` per kind.
  A module is what mdsvex compiles: `{ default: Component; metadata?: Record<string, unknown> }`.
- `Blog`: `config`, `urls`, `posts()` (every module loaded once, memoised; for server loads),
  `post(slug)` (loads only that module; undefined when missing or a draft that is hidden).
- `Posts` (what `posts()` resolves to): `all` (newest first), `ofKind(kind)`, `find(slug)`,
  `filter(kind, tag)`, `tags(posts)` (most used first, then by name), `latest(n)`,
  `isKind(value)`, `summaries(posts)` (the serialisable `PostSummary` the list shows).
- `createPosts({ modules, urls, includeDrafts?, kinds? })`: the same over modules already loaded.
- A post: frontmatter (`title`, `date`, `updated?`, `period?`, `tags`, `summary`, `draft?`, `cover?`,
  `external?`) plus `slug` (file name), `kind`, `path` (`urls.post(slug)`), `readingMinutes`
  (`words / 220`, rounded, at least 1; 600 words when missing) and `component`. Dates are
  `YYYY-MM-DD`; an unquoted YAML date counts by its calendar date, anything else throws an error
  naming the file. `period` is the years a story is about, `YYYY` or `YYYY–YYYY` (a hyphen
  becomes an en dash); a wrong format or an end before the start throws the same way.
  It is shown in place of the date, and its last year decides the place in the list. A missing date sorts last as `1970-01-01`. Duplicate tags are dropped.
  `cover` is passed through for the site's own use. Drafts are left out unless
  `includeDrafts`.

### Dates and SEO

- `formatDate(iso)` → `9 Oct 2026` (`—` when empty), `formatLongDate(iso)` →
  `Friday, 9 October 2026`.
- `blogPageMeta(config)` → `{ title: '<pageTitle> — <titleSuffix>', description }`.
- `postMeta(config, post)` →
  `{ title: '<titlePrefix><title> — <titleSuffix>', description: summary }`.
- `articleLd(config, post)`: schema.org `Article`, with `temporalCoverage` from `period`; `jsonLdScript(data)`: the `<script>` tag,
  `<` escaped.
- `await loadBlogPost(blog, slug) → { post, meta }`; throws SvelteKit's 404 for an unknown
  slug or a hidden draft. Safe in a universal `+page.ts`: the browser downloads only the
  requested post's chunk.

## `@blog/kit/config` (Node only)

- `blogMarkdown({ crosslinks?, images?, shikiTheme?, mdsvex?, stripDrafts? }) → Plugin[]`: the Vite
  plugins for `vite.config.ts`, before `sveltekit()`. `mdsvex` options are spread over the kit's;
  its `plugins` run after the kit's. `stripDrafts` (default: on when `NODE_ENV=production`, i.e.
  `vite build`) loads a `draft: true` file as an empty module with only that flag, so a build
  ships neither its text nor its metadata, not in source maps either. Do not import posts with
  mdsvex's `?metadata`, `?text` or `?data` queries or Vite's `?raw`: those read the file itself,
  drafts included.
  It also fails on a wrong `date`, `updated` or `period`. `images` is
  `{ widths?: number[]; sizes?: string } | false`; the defaults are `DEFAULT_IMAGE_WIDTHS` and
  `DEFAULT_IMAGE_SIZES`. See "Images" in the [README](../README.md#images).
- `BLOG_EXTENSIONS = ['.md']`: also for the `extensions` of `sveltekit()`.
- `blogMdsvexOptions(options)`: the mdsvex options without the wrapper, so without cross-links
  and draft stripping. The kit turns smart punctuation on, gives links to other sites
  `rel="nofollow"` and leaves relative image URLs as written (`import_images: false`).
- `remarkCrosslinks(resolvers) → (source) => source`: turns `[[kind:ref]]` and
  `[[kind:ref|text]]` into markdown links, before mdsvex reads the post; `blogMarkdown` runs it
  for you. A resolver is `(ref, text) => { href, text? } | null`; the link text is the custom
  text, else the resolver's text, else `prettifySlug` of the lower-cased ref. Custom text is
  plain text (markup inside it is not parsed). Kinds without a resolver and refs a resolver
  rejects stay literal; code, attributes and shortcodes inside existing links are left alone, and
  so is an escaped `\[[dive:1]]`. Refs match `[a-z0-9-]+`, case-insensitive.
- `splitShortcodes(value, resolvers)`, `resolveShortcode(resolvers, kind, ref, text)`,
  `prettifySlug(slug)` (capitalises each `-`-separated word; does not lower-case).
- `shikiHighlighter(theme = 'css-variables')`: an mdsvex `highlight` function. Its `plugin`
  loads the grammars and has to be in the mdsvex `plugins`. Unknown languages render as plain
  text; the default `css-variables` theme reads `--blog-code-*` (see the kit README).

## `@blog/kit/server`

- `await loadBlogList(blog, url) → BlogListData` (`{ posts, tags, tag, kind }`, serialisable)
  from `?kind=` and `?tag=`; an unknown kind means all.
- `await feedXml(blog, { limit = 30 })` and `await feedResponse(blog, options)`: RSS 2.0 with
  each post's server-rendered HTML in `content:encoded` (a `]]>` inside is split over two CDATA
  sections), `application/rss+xml; charset=utf-8`, cached for an hour.
- `await blogSitemapEntries(blog) → { path, priority: '0.7' }[]` for every post on the site
  (external posts left out). The site writes the sitemap itself.
- `legacyKindRedirect(blog, kind, url)`: a 301 to `urls.list({ kind, tag })`, for sites that
  used to keep a kind under its own path.
- `loadBlogPost`, re-exported.

## Components (`@blog/kit`)

| Component      | Props                                                                              |
| -------------- | ---------------------------------------------------------------------------------- |
| `BlogListPage` | `data: BlogListData`, `config`, `urls?`, `lede?: Snippet`                          |
| `BlogPostPage` | `post`, `config`, `urls?`, `tagHref?: (tag, backHref) => string`                   |
| `PostList`     | `posts`, `compact?`, `config?`; render inside a `.blog` element                    |
| `PostPage`     | `post`, `backHref`, `backLabel`, `jsonLd?`, `config?`, `tagHref?: (tag) => string` |

`BlogPostPage` sends posts of the first kind back to `urls.list()` with `copy.backLabel` and
other kinds to `urls.list({ kind })` with `copy.kindBackLabels[kind]`; tags link to the same
list filtered by the tag (`/blog?kind=til&tag=x`) unless `tagHref` says otherwise. The list's
sidebar shows while the page is near the top, slides away while reading, and its Hide / Filters
buttons pin it, stored under `config.localStorageKey`. Hidden, it is `aria-hidden` and `inert`.

The page components' outermost element carries the `blog` class, the scope of the tokens.

## Widgets (`@blog/kit/widgets`)

- `await loadLatestWriting(blog, n = config.latestCount)` →
  `{ slug, kind, path, title, date, tags, summary }[]` for a server load.
- `<WritingTile posts config title? href? linkLabel? />`: kind labels, the list link and the
  default title and link text come from `config`.

## Routes in a consumer

```ts
// src/routes/blog/+page.server.ts
import { loadBlogList } from '@blog/kit/server';
import { blog } from '#lib/blog.ts';
export const load = ({ url }) => loadBlogList(blog, url);

// src/routes/blog/[slug]/+page.ts
import { loadBlogPost } from '@blog/kit/core';
import { blog } from '#lib/blog.ts';
export const load = ({ params }) => loadBlogPost(blog, params.slug);

// src/routes/feed.xml/+server.ts
import { feedResponse } from '@blog/kit/server';
import { blog } from '#lib/blog.ts';
export const GET = () => feedResponse(blog);
```

```svelte
<!-- src/routes/blog/+page.svelte -->
<script lang="ts">
  import { BlogListPage } from '@blog/kit';
  import { blogConfig, blogUrls } from '#lib/blog-config.ts';
  let { data } = $props();
</script>

<BlogListPage {data} config={blogConfig} urls={blogUrls}>
  {#snippet lede()}Articles and short <abbr title="Today I learned">TIL</abbr> notes.{/snippet}
</BlogListPage>

<!-- src/routes/blog/[slug]/+page.svelte -->
<BlogPostPage post={data.post} config={blogConfig} urls={blogUrls} />
```

The list page is a server load, so the browser never downloads post components for it; keep
its component free of `#lib/blog.ts`.

## Theming

See the host contract in the [README](../README.md#host-contract). Override any `--blog-*`
token on `.blog`, or your own `--color-*` names, and the kit follows.
