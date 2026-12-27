import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { BLOG_EXTENSIONS, blogMarkdown } from '@blog/kit/config';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    blogMarkdown({
      crosslinks: {
        demo: (ref) => (/^\d+$/.test(ref) ? { href: `/demo/${ref}`, text: `demo #${ref}` } : null),
      },
    }),
    sveltekit({
      extensions: ['.svelte', ...BLOG_EXTENSIONS],
      preprocess: vitePreprocess(),
      adapter: adapter(),
    }),
  ],
  server: { port: 5376, strictPort: true },
  preview: { port: 4376, strictPort: true },
});
