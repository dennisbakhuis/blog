import { blogPageMeta } from '@blog/kit/core';
import { loadBlogList } from '@blog/kit/server';
import { blog } from '#lib/blog.ts';

export const load = async ({ url }) => ({
  ...(await loadBlogList(blog, url)),
  meta: blogPageMeta(blog.config),
});
