import { loadBlogPost } from '@blog/kit/core';
import { blog } from '$lib/blog';

export const load = ({ params }) => loadBlogPost(blog, params.slug);
