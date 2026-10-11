/** The reference site's posts: its own markdown, handed to the kit. */
import { dev } from '$app/environment';
import { createBlog, type PostModule } from '@blog/kit/core';
import { blogConfig } from './blog-config';

export const blog = createBlog({
  config: blogConfig,
  sources: {
    blog: import.meta.glob<PostModule>('/src/content/blog/*.md', { eager: true }),
    til: import.meta.glob<PostModule>('/src/content/til/*.md', { eager: true }),
  },
  includeDrafts: dev,
});
