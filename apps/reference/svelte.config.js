import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { BLOG_EXTENSIONS, blogPreprocess } from '@blog/kit/config';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  extensions: ['.svelte', ...BLOG_EXTENSIONS],
  preprocess: [
    vitePreprocess(),
    blogPreprocess({
      crosslinks: {
        demo: (ref) => (/^\d+$/.test(ref) ? { href: `/demo/${ref}`, text: `demo #${ref}` } : null),
      },
    }),
  ],
  kit: {
    adapter: adapter(),
  },
};

export default config;
