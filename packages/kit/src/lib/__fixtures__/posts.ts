import type { PostSources } from '../core/posts.js';
import Body from './Body.svelte';

/** Two articles, two TIL notes and a draft, as `import.meta.glob` would hand them over. */
export const sources: PostSources = {
  blog: {
    '/src/content/blog/first-article.md': {
      default: Body,
      metadata: {
        title: 'First article',
        date: new Date('2025-03-02T00:00:00Z'),
        tags: ['python', 'data'],
        summary: 'The first one.',
        words: 1300,
      },
    },
    '/src/content/blog/elsewhere.md': {
      default: Body,
      metadata: {
        title: 'Published elsewhere',
        date: '2026-01-10',
        updated: '2026-02-01T10:00:00Z',
        tags: ['writing'],
        summary: 'A <guest> post & more.',
        external: 'https://example.com/post',
      },
    },
    '/src/content/blog/unfinished.md': {
      default: Body,
      metadata: { title: 'Unfinished', date: '2026-09-01', draft: true, tags: [] },
    },
  },
  til: {
    '/src/content/til/uv-scripts.md': {
      default: Body,
      metadata: {
        title: 'uv runs scripts',
        date: '2026-05-04',
        tags: ['python', 'uv'],
        summary: 'Inline deps.',
        words: 90,
      },
    },
    '/src/content/til/no-meta.md': { default: Body },
  },
};
