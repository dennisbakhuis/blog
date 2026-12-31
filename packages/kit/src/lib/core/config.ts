/**
 * The blog's configuration and the single place that knows its URLs. Every
 * list, post and feed link is built here, so a consumer can mount the blog
 * under another path by changing the config.
 */

/** One kind of post (a content folder): articles, TIL notes, links, … */
export type PostKindDef = {
  /** The kind's key: the `sources` key and the `?kind=` value. */
  kind: string;
  /** Singular label, e.g. on the home tile. */
  label: string;
  /** Plural label, in the list's kind filter and its count line. */
  plural: string;
  /** Prepended to the title in page titles and the feed, e.g. `TIL: `. */
  titlePrefix?: string;
  /** Lists of only this kind use the compact layout (no summary, no reading time). */
  compact?: boolean;
  /** A small badge before the title in mixed lists, e.g. `TIL`. */
  badge?: string;
};

/** The small interface strings of the list, post and tile; plain text. */
export type BlogUiCopy = {
  /** The kind filter's entry for every kind. */
  everything: string;
  /** The sidebar's title, its landmark name and the button that shows it again. */
  filters: string;
  /** The button that hides the sidebar. */
  hide: string;
  /** The label above the kind filter. */
  kind: string;
  /** The kind filter's navigation name. */
  kindNav: string;
  /** The label above the tag filter. */
  tags: string;
  /** The tag filter's navigation name. */
  tagNav: string;
  /** The tag filter's entry for every tag. */
  allTags: string;
  /** The sidebar's feed link. */
  rss: string;
  /** The count line: one post, several posts. */
  post: string;
  posts: string;
  /** The link that drops every filter. */
  clear: string;
  /** Reading time in a list (`6 min`). */
  minutes: string;
  /** Reading time on a post (`6 min read`). */
  minRead: string;
  /** Before the date a post was last updated. */
  updated: string;
  /** Before the years a story is about (`About 2019`). */
  about: string;
  /** Between those years when read aloud (`2017 to 2026`). */
  periodTo: string;
  /** The home tile's title and its link to the list. */
  latestTitle: string;
  latestLink: string;
  /** The label before the author's name under a post. */
  writtenBy: string;
  /** The navigation name of the previous and next post links, and the author block's name. */
  postNav: string;
  /** The link to the newer post under a post. */
  newer: string;
  /** The link to the older post under a post. */
  older: string;
};

/** Page and feed copy a site replaces with its own voice; all plain text. */
export type BlogCopy = {
  /** Unused; the list heading stands without a label above it. */
  kicker?: string;
  /** The list heading. */
  title: string;
  /** The list heading when filtered to one kind, by kind. */
  kindTitles?: Record<string, string>;
  /** Under the list heading, as plain text; `BlogListPage`'s `lede` snippet replaces it with markup. */
  lede: string;
  /** The list page's `<title>` before the suffix, e.g. `Blog`. */
  pageTitle: string;
  /** The list page's meta description. */
  description: string;
  /** The RSS channel title. */
  feedTitle: string;
  /** The RSS channel description. */
  feedDescription: string;
  /** The post page's back link to the list. */
  backLabel: string;
  /** The back link of posts of a kind that is not the first one, by kind. */
  kindBackLabels?: Record<string, string>;
  /** Interface strings; anything left out keeps the English default. */
  ui: BlogUiCopy;
};

/** The short author block under a post. */
export type BlogAuthor = {
  /** One line about the author; empty leaves the block with the name and the links. */
  bio?: string;
  /** Links under the bio; the feed link is always added. */
  links?: { label: string; href: string }[];
};

export type BlogConfig = {
  /** Where the list lives; posts are `<base>/<slug>`. */
  base: string;
  /** Where the RSS feed lives. */
  feedPath: string;
  siteName: string;
  /** Public origin without a trailing slash, for the feed and JSON-LD. */
  siteUrl: string;
  authorName: string;
  /** Ends every post title (`… — <suffix>`). */
  titleSuffix: string;
  /** The feed's `<language>`. */
  language: string;
  /** The kinds of post, in display order; the first is the main kind. */
  kinds: PostKindDef[];
  copy: BlogCopy;
  /** Where the list remembers whether its filter sidebar is pinned or hidden. */
  localStorageKey: string;
  /** How many posts a home-page tile shows by default. */
  latestCount: number;
  /** A tag gets a filter entry once this many posts carry it; the active tag always shows. */
  minTagPosts: number;
  /** The author block under every post. */
  author: BlogAuthor;
};

export const DEFAULT_KINDS: PostKindDef[] = [
  { kind: 'blog', label: 'Article', plural: 'Articles' },
  {
    kind: 'til',
    label: 'TIL',
    plural: 'TIL notes',
    titlePrefix: 'TIL: ',
    compact: true,
    badge: 'TIL',
  },
];

export const DEFAULT_UI: BlogUiCopy = {
  everything: 'Everything',
  filters: 'Filters',
  hide: 'Hide',
  kind: 'Kind',
  kindNav: 'Kind of post',
  tags: 'Tags',
  tagNav: 'Filter by tag',
  allTags: 'all',
  rss: 'RSS feed',
  post: 'post',
  posts: 'posts',
  clear: 'Clear',
  minutes: 'min',
  minRead: 'min read',
  updated: 'updated',
  about: 'About',
  periodTo: 'to',
  latestTitle: 'Writing',
  latestLink: 'All writing',
  writtenBy: 'Written by',
  postNav: 'More posts',
  newer: 'Newer',
  older: 'Older',
};

export const DEFAULT_COPY: BlogCopy = {
  title: 'Writing',
  kindTitles: { til: 'Today I learned' },
  lede: 'Articles and short notes.',
  pageTitle: 'Blog',
  description: 'Articles and short notes.',
  feedTitle: 'Writing',
  feedDescription: 'Blog posts and notes',
  backLabel: 'All writing',
  kindBackLabels: { til: 'All TIL notes' },
  ui: DEFAULT_UI,
};

export const DEFAULT_CONFIG: BlogConfig = {
  base: '/blog',
  feedPath: '/feed.xml',
  siteName: 'blog',
  siteUrl: 'http://localhost:3000',
  authorName: 'Author',
  titleSuffix: 'blog',
  language: 'en',
  kinds: DEFAULT_KINDS,
  copy: DEFAULT_COPY,
  localStorageKey: 'blog-filters',
  latestCount: 3,
  minTagPosts: 2,
  author: {},
};

/** A partial config over the defaults; `copy` and `copy.ui` merge key by key. */
export type BlogConfigInput = Partial<Omit<BlogConfig, 'copy'>> & {
  copy?: Partial<Omit<BlogCopy, 'ui'>> & { ui?: Partial<BlogUiCopy> };
};

/** The full config for a partial one: the defaults with `copy` and `copy.ui` merged key by key. */
export function resolveConfig(input: BlogConfigInput = {}): BlogConfig {
  const copy = input.copy ?? {};
  return {
    ...DEFAULT_CONFIG,
    ...input,
    copy: { ...DEFAULT_COPY, ...copy, ui: { ...DEFAULT_UI, ...copy.ui } },
  };
}

/** The definition of a kind, if the config knows it. */
export function kindDef(
  config: BlogConfig,
  kind: string | null | undefined,
): PostKindDef | undefined {
  return config.kinds.find((k) => k.kind === kind);
}

/** A kind's singular label (`Article`, `TIL`), or the kind itself when the config does not know it. */
export function kindLabel(config: Pick<BlogConfig, 'kinds'>, kind: string): string {
  return config.kinds.find((k) => k.kind === kind)?.label ?? kind;
}

/** The list heading for a kind filter (or none). */
export function listTitle(config: BlogConfig, kind: string | null): string {
  return (kind && config.copy.kindTitles?.[kind]) || config.copy.title;
}

/** A post title with its kind's prefix, e.g. `TIL: …`. */
export function prefixedTitle(config: BlogConfig, post: { kind: string; title: string }): string {
  return `${kindDef(config, post.kind)?.titlePrefix ?? ''}${post.title}`;
}

export type ListParams = { kind?: string | null; tag?: string | null };

export type BlogUrls = {
  base: string;
  list(params?: ListParams): string;
  post(slug: string): string;
  feed(): string;
};

/**
 * Pure URL builder for a config. The list query keeps `kind` before `tag`
 * and every value is encoded, so the default config yields `/blog`,
 * `/blog?kind=til`, `/blog?tag=x` and `/blog?kind=til&tag=x`.
 */
export function createUrls(config: Pick<BlogConfig, 'base' | 'feedPath'>): BlogUrls {
  const base = config.base.replace(/\/+$/, '');
  return {
    base: base || '/',
    list({ kind, tag } = {}) {
      const parts: string[] = [];
      if (kind) parts.push(`kind=${encodeURIComponent(kind)}`);
      if (tag) parts.push(`tag=${encodeURIComponent(tag)}`);
      return parts.length ? `${base || '/'}?${parts.join('&')}` : base || '/';
    },
    post: (slug) => `${base}/${encodeURIComponent(slug)}`,
    feed: () => config.feedPath,
  };
}
