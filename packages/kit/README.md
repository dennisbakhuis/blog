# @blog/kit

SvelteKit components, loaders, RSS feed and markdown pipeline for a blog whose posts live in the
host site. See [docs/KIT.md](https://github.com/dennisbakhuis/blog/blob/main/docs/KIT.md) for the API and the
[repository README](https://github.com/dennisbakhuis/blog#readme) for mounting it.

| Import                   | What                                                       |
| ------------------------ | ---------------------------------------------------------- |
| `@blog/kit`              | `BlogListPage`, `BlogPostPage`, `PostList`, `PostPage`     |
| `@blog/kit/core`         | Config and URLs, posts, dates, SEO, `loadBlogPost`         |
| `@blog/kit/config`       | `blogPreprocess` for `svelte.config.js` (Node only)        |
| `@blog/kit/server`       | `loadBlogList`, `feedResponse`, sitemap entries, redirects |
| `@blog/kit/widgets`      | `WritingTile` and `loadLatestWriting` for a home page      |
| `@blog/kit/styles/*.css` | `tokens.css`, `blog.css`                                   |

Scripts: `pnpm test`, `pnpm test:coverage`, `pnpm check`, `pnpm lint`, `pnpm build`
(svelte-package + publint).
