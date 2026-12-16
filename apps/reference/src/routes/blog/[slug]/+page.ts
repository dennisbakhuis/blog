import { loadBlogPost } from '@blog/kit/core';
import { blog } from '$lib/blog';

export const load = async ({ params, data }) => ({
  ...data,
  ...(await loadBlogPost(blog, params.slug)),
});
