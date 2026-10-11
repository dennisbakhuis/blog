/** The home tile's data: the latest posts, serialisable. */
import type { Blog } from '../core/blog.js';

export type WritingItem = {
  slug: string;
  kind: string;
  path: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
};

/** The newest `n` posts (default `config.latestCount`) as plain objects for a server load. */
export function loadLatestWriting(blog: Blog, n: number = blog.config.latestCount): WritingItem[] {
  return blog.posts.latest(n).map(({ slug, kind, path, title, date, tags, summary }) => ({
    slug,
    kind,
    path,
    title,
    date,
    tags,
    summary,
  }));
}
