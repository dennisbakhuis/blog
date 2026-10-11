/** The home tile's data: the latest posts, serialisable. */
import type { Blog } from '../core/blog.js';
import type { Post } from '../core/posts.js';

export type WritingItem = Pick<
  Post,
  'slug' | 'kind' | 'path' | 'title' | 'date' | 'tags' | 'summary'
>;

/** The newest `n` posts (default `config.latestCount`) as plain objects for a server load. */
export async function loadLatestWriting(
  blog: Blog,
  n: number = blog.config.latestCount,
): Promise<WritingItem[]> {
  const posts = await blog.posts();
  return posts.latest(n).map(({ slug, kind, path, title, date, tags, summary }) => ({
    slug,
    kind,
    path,
    title,
    date,
    tags,
    summary,
  }));
}
