import type { PostModules, PostSources } from '../core/posts.js';
import Body from './Body.svelte';
import Cdata from './Cdata.svelte';

/** Two articles, two TIL notes and a draft, as loaded modules. */
export const modules: PostModules = {
  blog: {
    '/src/content/blog/first-article.md': {
      default: Body,
      metadata: {
        title: 'First article',
        date: new Date('2025-03-02T00:00:00Z'),
        tags: ['python', 'data', 'python'],
        summary: 'The first one.',
        words: 1300,
      },
    },
    '/src/content/blog/elsewhere.md': {
      default: Cdata,
      metadata: {
        title: 'Published elsewhere',
        date: '2026-01-10',
        updated: '2026-02-01',
        tags: ['writing'],
        summary: 'A <guest> post & more.',
        external: 'https://example.com/post?a=1&b=2',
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

/** The same posts as lazy loaders, the way `import.meta.glob` hands them over; counts the loads. */
export function lazySources(): { sources: PostSources; loaded: string[] } {
  const loaded: string[] = [];
  const sources = Object.fromEntries(
    Object.entries(modules).map(([kind, byPath]) => [
      kind,
      Object.fromEntries(
        Object.entries(byPath).map(([path, module]) => [
          path,
          async () => {
            loaded.push(path);
            return module;
          },
        ]),
      ),
    ]),
  );
  return { sources, loaded };
}

export const sources: PostSources = lazySources().sources;
