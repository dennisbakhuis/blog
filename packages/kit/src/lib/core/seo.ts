/** Page titles, descriptions and JSON-LD for the blog's pages. */
import { prefixedTitle, type BlogConfig } from './config.js';

export type PageMeta = { title: string; description: string };

/** Absolute URL of a path on the site, without a trailing slash. */
export function canonicalUrl(config: Pick<BlogConfig, 'siteUrl'>, path: string): string {
  return `${config.siteUrl}${path === '/' ? '' : path.replace(/\/$/, '')}`;
}

/** Meta for the list page. */
export function blogPageMeta(config: BlogConfig): PageMeta {
  return {
    title: `${config.copy.pageTitle} — ${config.titleSuffix}`,
    description: config.copy.description,
  };
}

/** Meta for a post page: the kind's prefix, the title and the site suffix. */
export function postMeta(
  config: BlogConfig,
  post: { kind: string; title: string; summary: string },
): PageMeta {
  return {
    title: `${prefixedTitle(config, post)} — ${config.titleSuffix}`,
    description: post.summary,
  };
}

/** schema.org `Article` for a post. */
export function articleLd(
  config: BlogConfig,
  post: {
    title: string;
    summary: string;
    path: string;
    date: string;
    updated?: string;
    period?: string;
  },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.summary,
    url: canonicalUrl(config, post.path),
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    ...(post.period && { temporalCoverage: post.period.replace('–', '/') }),
    author: { '@type': 'Person', name: config.authorName, url: `${config.siteUrl}/` },
  };
}

/** A JSON-LD `<script>` tag with `<` escaped, safe for `{@html}`. */
export function jsonLdScript(data: Record<string, unknown>): string {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}
