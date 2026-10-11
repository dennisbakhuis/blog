/** The post page's load, safe in a universal `+page.ts`. */
import { error } from '@sveltejs/kit';
import type { Blog } from './blog.js';
import type { Post, PostSummary, TagCount } from './posts.js';
import { postMeta, type PageMeta } from './seo.js';

export type BlogPostData = { post: Post; meta: PageMeta };

/** The post for a slug and its page meta; a 404 when there is none. */
export function loadBlogPost(blog: Blog, slug: string): BlogPostData {
  const post = blog.posts.find(slug);
  if (!post) error(404, 'Post not found');
  return { post, meta: postMeta(blog.config, post) };
}

/** What the list page renders; serialisable, so it can come from a server load. */
export type BlogListData = {
  posts: PostSummary[];
  tags: TagCount[];
  tag: string | null;
  kind: string | null;
};
