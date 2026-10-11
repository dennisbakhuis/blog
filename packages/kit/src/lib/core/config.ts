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

/** Page and feed copy a site replaces with its own voice. */
export type BlogCopy = {
  /** The small label above the list heading. */
  kicker: string;
  /** The list heading. */
  title: string;
  /** The list heading when filtered to one kind, by kind. */
  kindTitles?: Record<string, string>;
  /** Under the list heading; trusted HTML (the site's own config). */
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

export const DEFAULT_COPY: BlogCopy = {
  kicker: 'Blog',
  title: 'Writing',
  kindTitles: { til: 'Today I learned' },
  lede: 'Articles and short notes.',
  pageTitle: 'Blog',
  description: 'Articles and short notes.',
  feedTitle: 'Writing',
  feedDescription: 'Blog posts and notes',
  backLabel: 'All writing',
  kindBackLabels: { til: 'All TIL notes' },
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
};

/** A partial config over the defaults; `copy` merges key by key. */
export type BlogConfigInput = Partial<Omit<BlogConfig, 'copy'>> & { copy?: Partial<BlogCopy> };

/** The full config for a partial one: the defaults with `copy` merged key by key. */
export function resolveConfig(input: BlogConfigInput = {}): BlogConfig {
  return { ...DEFAULT_CONFIG, ...input, copy: { ...DEFAULT_COPY, ...input.copy } };
}

/** The definition of a kind, if the config knows it. */
export function kindDef(
  config: BlogConfig,
  kind: string | null | undefined,
): PostKindDef | undefined {
  return config.kinds.find((k) => k.kind === kind);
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
 * and encodes the tag, so the default config yields `/blog`, `/blog?kind=til`,
 * `/blog?tag=x` and `/blog?kind=til&tag=x`.
 */
export function createUrls(config: Pick<BlogConfig, 'base' | 'feedPath'>): BlogUrls {
  const base = config.base.replace(/\/+$/, '');
  return {
    base: base || '/',
    list({ kind, tag } = {}) {
      const parts: string[] = [];
      if (kind) parts.push(`kind=${kind}`);
      if (tag) parts.push(`tag=${encodeURIComponent(tag)}`);
      return parts.length ? `${base || '/'}?${parts.join('&')}` : base || '/';
    },
    post: (slug) => `${base}/${slug}`,
    feed: () => config.feedPath,
  };
}
