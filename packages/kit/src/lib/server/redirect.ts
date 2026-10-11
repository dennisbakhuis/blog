/** Redirects for sites that used to keep a kind under its own path (`/til` → `/blog?kind=til`). */
import { redirect } from '@sveltejs/kit';
import type { Blog } from '../core/blog.js';

/** A 301 to the list filtered by `kind`, keeping a `?tag=` filter. */
export function legacyKindRedirect(blog: Blog, kind: string, url: URL): never {
  redirect(301, blog.urls.list({ kind, tag: url.searchParams.get('tag') }));
}
