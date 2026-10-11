/** The list page's server load. */
import type { Blog } from '../core/blog.js';
import type { BlogListData } from '../core/load.js';

/**
 * Posts for `?kind=` and `?tag=`, with the tag counts of the kind. An unknown
 * kind means all kinds. Serialisable, so the list page ships no post components.
 */
export async function loadBlogList(blog: Blog, url: URL): Promise<BlogListData> {
  const posts = await blog.posts();
  const kindParam = url.searchParams.get('kind');
  const kind = posts.isKind(kindParam) ? kindParam : null;
  const tag = url.searchParams.get('tag');
  return {
    posts: posts.summaries(posts.filter(kind, tag)),
    tags: posts.tags(posts.filter(kind, null)),
    tag,
    kind,
  };
}
