import { loadPostNeighbours } from '@blog/kit/server';
import { blog } from '#lib/blog.ts';

export const load = async ({ params }) => ({
  neighbours: await loadPostNeighbours(blog, params.slug),
});
