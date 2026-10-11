/** Sitemap entries for the posts; the site writes the sitemap itself. */
import type { Blog } from '../core/blog.js';

export type SitemapEntry = { path: string; priority: string };

/** Every post hosted on the site (external posts are left out), at priority 0.7. */
export async function blogSitemapEntries(blog: Blog): Promise<SitemapEntry[]> {
  const posts = await blog.posts();
  return posts.all.filter((p) => !p.external).map((p) => ({ path: p.path, priority: '0.7' }));
}
