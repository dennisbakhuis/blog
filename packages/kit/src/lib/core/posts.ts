/**
 * Posts from the consumer's markdown modules. The site globs its own content
 * (`import.meta.glob('/src/content/blog/*.md', { eager: true })`) and hands
 * the modules over by kind; articles and notes become one stream, newest first.
 */
import type { Component } from 'svelte';
import type { BlogConfig, BlogUrls } from './config.js';

/** Frontmatter the kit reads. */
export type PostMeta = {
  title: string;
  date: string;
  updated?: string;
  tags: string[];
  summary: string;
  draft?: boolean;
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

/** Modules by kind, then by file path, exactly as `import.meta.glob` returns them. */
export type PostSources = Record<string, Record<string, PostModule>>;

/** The serialisable part of a post that a list shows. */
export type PostSummary = {
  path: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  readingMinutes: number;
  external?: string;
  kind: string;
};

export type TagCount = { tag: string; count: number };

export type Posts = {
  /** Every post, newest first. */
  all: Post[];
  ofKind(kind: string): Post[];
  find(slug: string): Post | undefined;
  /** Posts of a kind (or all) carrying a tag (or any). */
  filter(kind: string | null, tag: string | null): Post[];
  /** Tags with their counts, most used first, then by name. */
  tags(posts: Post[]): TagCount[];
  latest(n: number): Post[];
  isKind(value: string | null | undefined): value is string;
  summaries(posts: Post[]): PostSummary[];
};

const DEFAULT_WORDS = 600;
const WORDS_PER_MINUTE = 220;

/** mdsvex parses unquoted YAML dates into Date objects; keep ISO strings either way. */
export function isoDate(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'string' && value) return value.slice(0, 10);
  return undefined;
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

export function toPost(kind: string, path: string, module: PostModule, urls: BlogUrls): Post {
  const m = module.metadata ?? {};
  const slug = slugOf(path);
  return {
    slug,
    kind,
    path: urls.post(slug),
    title: String(m.title ?? slug),
    date: isoDate(m.date) ?? '1970-01-01',
    updated: isoDate(m.updated),
    tags: Array.isArray(m.tags) ? m.tags.map(String) : [],
    summary: String(m.summary ?? ''),
    draft: m.draft === true,
    cover: m.cover ? String(m.cover) : undefined,
    external: m.external ? String(m.external) : undefined,
    readingMinutes: readingMinutes(m.words),
    component: module.default,
  };
}

function byDateDesc(a: Post, b: Post): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

export function countTags(posts: { tags: string[] }[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function summarise(post: Post): PostSummary {
  const { path, title, date, tags, summary, readingMinutes, external, kind } = post;
  return { path, title, date, tags, summary, readingMinutes, external, kind };
}

export type CreatePostsOptions = {
  sources: PostSources;
  urls: BlogUrls;
  /** Show posts marked `draft: true` (pass `dev` from `$app/environment`). */
  includeDrafts?: boolean;
  /** The known kinds; defaults to the `sources` keys. */
  kinds?: BlogConfig['kinds'];
};

export function createPosts({
  sources,
  urls,
  includeDrafts = false,
  kinds,
}: CreatePostsOptions): Posts {
  const known = new Set(kinds ? kinds.map((k) => k.kind) : Object.keys(sources));
  const all = Object.entries(sources)
    .flatMap(([kind, modules]) =>
      Object.entries(modules).map(([path, module]) => toPost(kind, path, module, urls)),
    )
    .filter((p) => !p.draft || includeDrafts)
    .sort(byDateDesc);

  return {
    all,
    ofKind: (kind) => all.filter((p) => p.kind === kind),
    find: (slug) => all.find((p) => p.slug === slug),
    filter: (kind, tag) =>
      all.filter((p) => (!kind || p.kind === kind) && (!tag || p.tags.includes(tag))),
    tags: countTags,
    latest: (n) => all.slice(0, n),
    isKind: (value): value is string => typeof value === 'string' && known.has(value),
    summaries: (posts) => posts.map(summarise),
  };
}
