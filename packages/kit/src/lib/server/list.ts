/** The list page's server load. */
import type { Blog } from '../core/blog.js';
import type { BlogListData } from '../core/load.js';

/**
 * Posts for `?kind=` and `?tag=`, with the tag counts of the kind. An unknown
 * kind means all kinds. Serialisable, so the list page ships no post components.
 */
export function loadBlogList(blog: Blog, url: URL): BlogListData {
  const kindParam = url.searchParams.get('kind');
  const kind = blog.posts.isKind(kindParam) ? kindParam : null;
  const tag = url.searchParams.get('tag');
  const posts = blog.posts.summaries(blog.posts.filter(kind, tag));
  return { posts, tags: blog.posts.tags(blog.posts.filter(kind, null)), tag, kind };
}
