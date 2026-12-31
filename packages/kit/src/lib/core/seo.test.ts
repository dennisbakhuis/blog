import { describe, expect, it } from 'vitest';
import { resolveConfig } from './config.js';
import { articleLd, blogPageMeta, canonicalUrl, jsonLdScript, postMeta } from './seo.js';

const config = resolveConfig({
  siteUrl: 'https://example.org',
  authorName: 'Sam Example',
  titleSuffix: 'Sam Example',
  copy: { pageTitle: 'Blog', description: 'Notes.' },
});

describe('seo', () => {
  it('describes the list page', () => {
    expect(blogPageMeta(config)).toEqual({ title: 'Blog — Sam Example', description: 'Notes.' });
  });

  it('prefixes the title of a post by its kind', () => {
    expect(postMeta(config, { kind: 'til', title: 'A', summary: 'B' })).toEqual({
      title: 'TIL: A — Sam Example',
      description: 'B',
    });
    expect(postMeta(config, { kind: 'blog', title: 'A', summary: 'B' }).title).toBe(
      'A — Sam Example',
    );
  });

  it('builds canonical URLs', () => {
    expect(canonicalUrl(config, '/')).toBe('https://example.org');
    expect(canonicalUrl(config, '/blog/a/')).toBe('https://example.org/blog/a');
  });

  it('describes an article', () => {
    const article = articleLd(config, {
      title: 'A',
      summary: 'B',
      path: '/blog/a',
      date: '2024-01-01',
    });
    expect(article).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'A',
      description: 'B',
      url: 'https://example.org/blog/a',
      datePublished: '2024-01-01',
      dateModified: '2024-01-01',
      author: { '@type': 'Person', name: 'Sam Example', url: 'https://example.org/' },
    });
    expect(
      articleLd(config, { title: 'A', summary: '', path: '/a', date: '1', updated: '2' })
        .dateModified,
    ).toBe('2');
  });

  it('adds the period of a story as its temporal coverage', () => {
    const post = { title: 'A', summary: '', path: '/a', date: '2026-01-01' };
    expect(articleLd(config, { ...post, period: '2019' }).temporalCoverage).toBe('2019');
    expect(articleLd(config, { ...post, period: '2017–2026' })).toMatchObject({
      datePublished: '2026-01-01',
      temporalCoverage: '2017/2026',
    });
    expect(articleLd(config, post)).not.toHaveProperty('temporalCoverage');
  });

  it('escapes closing tags in JSON-LD', () => {
    const html = jsonLdScript({ x: '</script>' });
    expect(html).not.toContain('</script>"');
    expect(html).toBe('<script type="application/ld+json">{"x":"\\u003c/script>"}</script>');
  });
});
