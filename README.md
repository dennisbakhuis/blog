# blog

A blog you can add to your own SvelteKit site: the list page with kind and tag filters, the post
page, an RSS feed, sitemap entries, a home-page tile and the markdown pipeline (mdsvex, Shiki,
`[[kind:ref]]` cross-links). Your posts stay markdown files in your own repository; the kit
turns them into pages.

**Status:** 0.5.0 (`@blog/kit`, see [CHANGELOG.md](CHANGELOG.md)), not yet published to npm;
consumers vendor the kit as a packed tarball (`cd packages/kit && pnpm pack`, which builds
first).

| Package          | What                                                                   | Where                 |
| ---------------- | ---------------------------------------------------------------------- | --------------------- |
| `packages/kit`   | `@blog/kit`: page components, loaders, feed, markdown pipeline, styles | Svelte 5, SvelteKit 3 |
| `apps/reference` | Minimal SvelteKit app with sample posts; dev playground and E2E target |                       |
| `docs/`          | `KIT.md`: the API reference                                            |                       |

Code is AGPL-3.0-only (see `LICENSE` and `NOTICE`); the sample posts in `apps/reference` are CC0.

## Quick start

Needs Node 26.9 or later (`.nvmrc`) and pnpm.

```fish
pnpm install
pnpm --filter reference dev      # http://localhost:5376, drafts shown
pnpm lint; pnpm format:check; pnpm check; pnpm test; pnpm build
pnpm exec playwright install chromium   # once
pnpm e2e
```

## Mounting it in a site

```sh
pnpm add @blog/kit      # brings mdsvex and shiki; svelte, @sveltejs/kit and vite are peers
```

1. **Markdown pipeline** in `vite.config.ts`, before `sveltekit()`:

   ```ts
   import { BLOG_EXTENSIONS, blogMarkdown } from '@blog/kit/config';

   const crosslinks = { dive: (ref: string) => ({ href: `/dive/${ref}` }) };

   export default defineConfig({
     plugins: [
       blogMarkdown({ crosslinks }),
       sveltekit({
         extensions: ['.svelte', ...BLOG_EXTENSIONS],
         preprocess: vitePreprocess(),
         adapter: adapter(),
       }),
     ],
   });
   ```

   Production builds replace drafts by an empty module, so neither their text nor their
   metadata reaches the build. The posts may live outside the project; allow Vite to serve
   them in development with `server.fs.allow`.

2. **Config** without post modules (`src/lib/blog-config.ts`), importable anywhere:

   ```ts
   import { createUrls, resolveConfig } from '@blog/kit/core';

   export const blogConfig = resolveConfig({
     siteName: 'example.org',
     siteUrl: 'https://example.org',
     authorName: 'Sam',
     titleSuffix: 'Sam',
   });
   export const blogUrls = createUrls(blogConfig);
   ```

3. **Posts** (`src/lib/blog.ts`): glob your own content lazily and hand the loaders over by
   kind. Each post becomes its own chunk; a post page loads only its own module.

   ```ts
   import { dev } from '$app/env';
   import { createBlog } from '@blog/kit/core';
   import { blogConfig } from './blog-config.ts';

   export const blog = createBlog({
     config: blogConfig,
     sources: {
       blog: import.meta.glob('/src/content/blog/*.md'),
       til: import.meta.glob('/src/content/til/*.md'),
     },
     includeDrafts: dev,
   });
   ```

4. **Routes**, each a few lines: `blog/+page.server.ts` (`loadBlogList`), `blog/+page.svelte`
   (`BlogListPage`), `blog/[slug]/+page.ts` (`loadBlogPost`), `blog/[slug]/+page.svelte`
   (`BlogPostPage`) and `feed.xml/+server.ts` (`feedResponse`). See [docs/KIT.md](docs/KIT.md)
   and `apps/reference/src/routes`.

5. **Styles** once, in the root layout: `@blog/kit/styles/tokens.css` and
   `@blog/kit/styles/blog.css`.

## Config

| Key               | Default                        | What                                                       |
| ----------------- | ------------------------------ | ---------------------------------------------------------- |
| `base`            | `/blog`                        | The list; posts are `<base>/<slug>`                        |
| `feedPath`        | `/feed.xml`                    | The RSS feed                                               |
| `siteName`        | `blog`                         | The site's name                                            |
| `siteUrl`         | `http://localhost:3000`        | Public origin for the feed and JSON-LD                     |
| `authorName`      | `Author`                       | JSON-LD author                                             |
| `titleSuffix`     | `blog`                         | Ends every page title (`… — <suffix>`)                     |
| `language`        | `en`                           | The feed's `<language>`                                    |
| `kinds`           | articles (`blog`), TIL (`til`) | Kinds of post in display order; the first is the main kind |
| `copy`            | neutral English                | Headings, lede, meta, feed, back links; all plain text     |
| `copy.ui`         | English                        | Interface strings: filters, buttons, counts, reading time  |
| `localStorageKey` | `blog-filters`                 | Remembers a pinned or hidden filter sidebar                |
| `latestCount`     | `3`                            | Posts on the home tile                                     |

Frontmatter: `title`, `date` (`YYYY-MM-DD`; anything else fails the build naming the file),
`tags`, `summary`, `words` (reading time at 220 words a minute), optional `updated`, `draft`,
`period` (the years the story
is about, `"2019"` or `"2017–2026"`, shown in place of the date and used to order the list; `date`
stays the publication date, for the feed), `external` (the list and the feed link out) and `cover` (passed through on the post for the
site's own use; the kit does not render it).

## Writing posts

mdsvex 1 reads its own Markdown dialect. Most of it is ordinary Markdown, with these differences:

| For        | Write                         | Not                                        |
| ---------- | ----------------------------- | ------------------------------------------ |
| Bold       | `*bold*`                      | `**bold**` (nests two `<strong>` elements) |
| Italic     | `_italic_`                    | `*italic*` (that is bold)                  |
| Heading    | `## Heading`                  | underlined with `===` or `---`             |
| Code block | a fence of backticks          | `~~~`, or four spaces of indent            |
| Line break | a backslash at the line's end | two spaces                                 |
| Bare URL   | `<https://example.com>`       | `https://example.com` (stays text)         |
| Em dash    | `—` or `---`                  | `--` (an en dash)                          |

`npx @mdsvex/migrate --smartypants <posts>` rewrites posts written in ordinary Markdown in place.
It also escapes the cross-links (`\[\[dive:1\]\]`), which turns them into plain text: take those
backslashes out again.

## Images

Put the picture next to the post (or in a folder beside it) and write ordinary Markdown:

```md
![A reef with orange fish](./reef.jpg 'Optional caption')
```

At build time (and on demand in dev) the image becomes AVIF with a WebP fallback at 480, 800
and 1600 px, never wider than the original, with `width`, `height` and `sizes`, turned upright
and without any metadata (GPS, camera, dates). The files have content hashes in their names. An
image on its own, between blank lines, becomes a `<figure>` with the title as its caption (plain
text). The first image is loaded at once when it stands near the top, the others lazily.

The build fails, naming the file and line, on an image without alt text and on a relative image
that is missing or is not `.jpg`, `.png`, `.webp`, `.avif` or `.tiff`. No spaces in the path
(write `%20`). Images with a root (`/…`) or absolute URL, and raw `<img>` HTML, are left as
written and are not stripped of anything. `blogMarkdown({ images: { widths, sizes } })` changes
the widths and the `sizes` attribute (default: the 656 px text column of the default
`--blog-container-narrow`); `images: false` turns it all off. The conversion is
[vite-imagetools](https://github.com/JonasKruckenberg/imagetools) with sharp, cached in
`node_modules/.cache/imagetools`; nothing is needed at runtime.

## Host contract

The components read only `--blog-*` tokens, set on `:where(.blog)` in `tokens.css`. Each maps
onto a host token with a dark fallback, so a site that already defines these needs no mapping:

`--color-surface`, `--color-surface-2`, `--color-text`, `--color-text-muted`,
`--color-text-faint`, `--color-border`, `--color-border-strong`, `--color-accent`,
`--color-accent-soft`, `--color-abyss` (code blocks), `--font-display`, `--font-mono`,
`--radius-sm`, `--radius`, `--container-max`, `--container-narrow`, `--space-page-x`,
`--space-section`, `--header-h`.

Everything else the pages need ships in `blog.css` as `.blog-*` classes scoped under
`:where(.blog)` (container, kicker, numbers, ghost buttons, tags, post prose). Headings,
paragraphs, links, `code` and the focus ring keep the host's own element styles, and the body
font is the host's.
