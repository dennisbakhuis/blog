import { loadBlogPost } from '@blog/kit/core';
import { blog } from '#lib/blog.ts';

export const load = async ({ params, data }) => ({
  ...data,
  ...(await loadBlogPost(blog, params.slug)),
});
