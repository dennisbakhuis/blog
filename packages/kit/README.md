# @blog/kit

SvelteKit components, loaders, RSS feed and markdown pipeline for a blog whose posts live in the
host site. See [docs/KIT.md](https://github.com/dennisbakhuis/blog/blob/main/docs/KIT.md) for the API and the
[repository README](https://github.com/dennisbakhuis/blog#readme) for mounting it. Needs SvelteKit 3,
Svelte 5.57.1 or later and Vite 8.

| Import                   | What                                                       |
| ------------------------ | ---------------------------------------------------------- |
| `@blog/kit`              | `BlogListPage`, `BlogPostPage`, `PostList`, `PostPage`     |
| `@blog/kit/core`         | Config and URLs, posts, dates, SEO, `loadBlogPost`         |
| `@blog/kit/config`       | `blogMarkdown` for `vite.config.ts` (Node only)            |
| `@blog/kit/server`       | `loadBlogList`, `feedResponse`, sitemap entries, redirects |
| `@blog/kit/widgets`      | `WritingTile` and `loadLatestWriting` for a home page      |
| `@blog/kit/styles/*.css` | `tokens.css`, `blog.css`                                   |

## Theming and code highlighting

Code fences are highlighted at build time with Shiki. The default theme is `css-variables`
(`DEFAULT_SHIKI_THEME`): tokens carry no fixed colours, they read these custom properties, so
code follows the host's palette and needs no theme switch:

`--blog-code-foreground`, `--blog-code-background`, `--blog-code-token-keyword`,
`--blog-code-token-function`, `--blog-code-token-parameter`, `--blog-code-token-constant`,
`--blog-code-token-string`, `--blog-code-token-string-expression`, `--blog-code-token-comment`,
`--blog-code-token-punctuation`, `--blog-code-token-link`.

`blog.css` defines defaults (tints of chart blue and green on the ink panel, each at least 4.5:1)
on `:root`, so highlighted code has colours even when `PostBody` content is rendered outside
`.blog`. Inside `.blog` the foreground and background follow `--blog-color-code-text` and
`--blog-color-code-bg`; override any `--blog-code-*` on `.blog` to retheme. Pass
`blogMarkdown({ shikiTheme: 'github-dark-default' })` (any bundled Shiki theme) to opt out.

Scripts: `pnpm test`, `pnpm test:coverage`, `pnpm check`, `pnpm lint`, `pnpm build`
(svelte-package + publint).
