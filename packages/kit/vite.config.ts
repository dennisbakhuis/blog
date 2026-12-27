import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Component tests mount Svelte in jsdom, which needs the browser build of
// the runtime rather than the server one Vitest resolves by default; the
// feed and SSR tests opt back into the server build per file.
export default defineConfig({
  plugins: [sveltekit({ preprocess: vitePreprocess(), adapter: adapter() })],
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{js,ts}'],
    passWithNoTests: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/lib/**/*.ts'],
      exclude: ['src/**/*.{test,spec}.{ts,js}', 'src/**/*.d.ts', 'src/lib/**/index.ts'],
      thresholds: {
        'src/lib/core/**': { lines: 85, functions: 85, branches: 80, statements: 85 },
        'src/lib/server/**': { lines: 85, functions: 85, branches: 80, statements: 85 },
      },
    },
  },
});
