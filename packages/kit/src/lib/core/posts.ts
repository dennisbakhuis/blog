/**
 * Posts from the consumer's markdown modules. The site globs its own content
 * lazily (`import.meta.glob('/src/content/blog/*.md')`, one loader per file)
 * and hands the loaders over by kind, so every post is its own chunk and a
 * post page loads only its own module. The server loads them all for the
 * list, the feed and the sitemap: articles and notes become one stream,
 * newest first by the year they are about, then by date.
 */
import type { Component } from 'svelte';
import type { BlogConfig, BlogUrls } from './config.js';

/** Frontmatter the kit reads. Dates are `YYYY-MM-DD`. */
export type PostMeta = {
  title: string;
  date: string;
  updated?: string;
  /** The years the story is about: `2019` or `2017–2026`. Shown in place of the date. */
  period?: string;
  tags: string[];
  summary: string;
  draft?: boolean;
  /** Passed through for the site's own use; the kit does not render it. */
  cover?: string;
  external?: string;
};

export type Post = PostMeta & {
  slug: string;
  kind: string;
  path: string;
  readingMinutes: number;
  component: Component;
};

/** A compiled markdown module as mdsvex produces it. */
export type PostModule = { default: Component; metadata?: Record<string, unknown> };

/** Loads one post module; what a lazy `import.meta.glob` returns per path. */
export type PostLoader = () => Promise<unknown>;

/** Loaders by kind, then by file path, exactly as a lazy `import.meta.glob` returns them. */
export type PostSources = Record<string, Record<string, PostLoader>>;

/** Loaded modules by kind, then by file path. */
export type PostModules = Record<string, Record<string, PostModule>>;

/** The serialisable part of a post that a list shows. */
export type PostSummary = {
  path: string;
  title: string;
  date: string;
  period?: string;
  tags: string[];
  summary: string;
  readingMinutes: number;
  external?: string;
  kind: string;
};

/** A link to another post. */
export type PostLink = { path: string; title: string; kind: string };

/** The posts next to one in time, of the same kind; either is absent at the ends. */
export type PostNeighbours = { newer?: PostLink; older?: PostLink };

export type TagCount = { tag: string; count: number };

export type Posts = {
  /** Every post, newest first by `postYear`, then by `date`. */
  all: Post[];
  ofKind(kind: string): Post[];
  find(slug: string): Post | undefined;
  /** Posts of a kind (or all) carrying a tag (or any). */
  filter(kind: string | null, tag: string | null): Post[];
  /** Tags with their counts, most used first, then by name. */
  tags(posts: Post[]): TagCount[];
  /** The last published ones, by `date`; what the feed uses. */
  latest(n: number): Post[];
  isKind(value: string | null | undefined): value is string;
  summaries(posts: Post[]): PostSummary[];
};

const DEFAULT_WORDS = 600;
const WORDS_PER_MINUTE = 220;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** A YAML date after a frontmatter parser made it a Date and mdsvex serialised it: UTC midnight. */
const YAML_DATE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.000)?Z$/;

/**
 * A frontmatter date as `YYYY-MM-DD`, undefined when missing. mdsvex hands a
 * date over as written; a site's own YAML parser may make it a Date at UTC
 * midnight or its JSON string (`2026-06-02T00:00:00.000Z`), and then its UTC
 * calendar date is the one written in the file. Anything else throws, naming
 * the file.
 */
export function isoDate(value: unknown, file = 'a post'): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const iso =
    value instanceof Date && !Number.isNaN(value.getTime())
      ? value.toISOString().slice(0, 10)
      : typeof value === 'string' && ISO_DATE.test(value)
        ? value
        : typeof value === 'string'
          ? (YAML_DATE.exec(value)?.[1] ?? null)
          : null;
  const parsed = iso ? new Date(`${iso}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso)
    throw new Error(`${file}: dates must be YYYY-MM-DD, got ${JSON.stringify(String(value))}`);
  return iso;
}

const PERIOD = /^(\d{4})(?:[-–](\d{4}))?$/;

/**
 * A frontmatter period as `YYYY` or `YYYY–YYYY` (en dash), undefined when
 * missing. A plain hyphen is accepted, and so is a single unquoted year.
 * Anything else, or an end before the start, throws, naming the file.
 */
export function storyPeriod(value: unknown, file = 'a post'): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const match =
    typeof value === 'string' || typeof value === 'number' ? PERIOD.exec(String(value)) : null;
  if (!match)
    throw new Error(
      `${file}: period must be YYYY or YYYY–YYYY, got ${JSON.stringify(String(value))}`,
    );
  const [, start, end] = match;
  if (!end) return start;
  if (end < start)
    throw new Error(`${file}: period ends before it starts, got ${JSON.stringify(String(value))}`);
  return `${start}–${end}`;
}

/** The file name without folder and `.md`. */
export function slugOf(path: string): string {
  return (path.split('/').pop() ?? path).replace(/\.md$/, '');
}

/** Reading time from the frontmatter's `words`, at least a minute. */
export function readingMinutes(words: unknown): number {
  const n = typeof words === 'number' ? words : DEFAULT_WORDS;
  return Math.max(1, Math.round(n / WORDS_PER_MINUTE));
}

/** True when the module's frontmatter says `draft: true`. */
export function isDraft(module: PostModule): boolean {
  return module.metadata?.draft === true;
}

export function toPost(kind: string, path: string, module: PostModule, urls: BlogUrls): Post {
  const m = module.metadata ?? {};
  const slug = slugOf(path);
  return {
    slug,
    kind,
    path: urls.post(slug),
    title: String(m.title ?? slug),
    date: isoDate(m.date, path) ?? '1970-01-01',
    updated: isoDate(m.updated, path),
    period: storyPeriod(m.period, path),
    tags: Array.isArray(m.tags) ? [...new Set(m.tags.map(String))] : [],
    summary: String(m.summary ?? ''),
    draft: m.draft === true,
    cover: m.cover ? String(m.cover) : undefined,
    external: m.external ? String(m.external) : undefined,
    readingMinutes: readingMinutes(m.words),
    component: module.default,
  };
}

/** The year a post is listed under: the last one of its period, or else that of its date. */
export function postYear(post: { date: string; period?: string }): string {
  return (post.period ?? post.date.slice(0, 4)).slice(-4);
}

function byDateDesc(a: Post, b: Post): number {
  return b.date.localeCompare(a.date);
}

function byYearDesc(a: Post, b: Post): number {
  return postYear(b).localeCompare(postYear(a)) || byDateDesc(a, b);
}

export function countTags(posts: { tags: string[] }[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * The newer and older post of the same kind as the one with `slug`, skipping
 * posts published elsewhere. Needs every post, so call it from a server load.
 */
export function neighbours(posts: Post[], slug: string): PostNeighbours {
  const current = posts.find((p) => p.slug === slug);
  if (!current) return {};
  const siblings = posts.filter((p) => p.kind === current.kind && (!p.external || p === current));
  const at = siblings.indexOf(current);
  const link = (p: Post | undefined): PostLink | undefined =>
    p && { path: p.path, title: p.title, kind: p.kind };
  return { newer: link(siblings[at - 1]), older: link(siblings[at + 1]) };
}

export function summarise(post: Post): PostSummary {
  const { path, title, date, period, tags, summary, readingMinutes, external, kind } = post;
  return { path, title, date, period, tags, summary, readingMinutes, external, kind };
}

export type CreatePostsOptions = {
  modules: PostModules;
  urls: BlogUrls;
  /** Show posts marked `draft: true` (pass `dev` from `$app/env`). */
  includeDrafts?: boolean;
  /** The known kinds; defaults to the `modules` keys. */
  kinds?: BlogConfig['kinds'];
};

/** The post stream over already loaded modules. */
export function createPosts({
  modules,
  urls,
  includeDrafts = false,
  kinds,
}: CreatePostsOptions): Posts {
  const known = new Set(kinds ? kinds.map((k) => k.kind) : Object.keys(modules));
  const all = Object.entries(modules)
    .flatMap(([kind, byPath]) =>
      Object.entries(byPath)
        .filter(([, module]) => includeDrafts || !isDraft(module))
        .map(([path, module]) => toPost(kind, path, module, urls)),
    )
    .sort(byYearDesc);

  return {
    all,
    ofKind: (kind) => all.filter((p) => p.kind === kind),
    find: (slug) => all.find((p) => p.slug === slug),
    filter: (kind, tag) =>
      all.filter((p) => (!kind || p.kind === kind) && (!tag || p.tags.includes(tag))),
    tags: countTags,
    latest: (n) => [...all].sort(byDateDesc).slice(0, n),
    isKind: (value): value is string => typeof value === 'string' && known.has(value),
    summaries: (posts) => posts.map(summarise),
  };
}

/** Load every module of every kind. */
export async function loadModules(sources: PostSources): Promise<PostModules> {
  const entries = await Promise.all(
    Object.entries(sources).map(async ([kind, byPath]) => {
      const loaded = await Promise.all(
        Object.entries(byPath).map(async ([path, load]) => [path, (await load()) as PostModule]),
      );
      return [kind, Object.fromEntries(loaded)] as const;
    }),
  );
  return Object.fromEntries(entries);
}

/** The kind and path of the source whose file name is `slug`, if any. */
export function locate(
  sources: PostSources,
  slug: string,
): { kind: string; path: string; load: PostLoader } | undefined {
  for (const [kind, byPath] of Object.entries(sources))
    for (const [path, load] of Object.entries(byPath))
      if (slugOf(path) === slug) return { kind, path, load };
  return undefined;
}
