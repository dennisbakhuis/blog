import { feedResponse } from '@blog/kit/server';
import { blog } from '#lib/blog.ts';

export const GET = () => feedResponse(blog, { limit: 30 });
