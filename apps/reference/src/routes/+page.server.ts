import { loadLatestWriting } from '@blog/kit/widgets';
import { blog } from '#lib/blog.ts';

export const load = async () => ({
  writing: await loadLatestWriting(blog),
  meta: { title: blog.config.siteName, description: blog.config.copy.description },
});
