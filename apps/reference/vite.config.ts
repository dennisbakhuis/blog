import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  server: { port: 5376, strictPort: true },
  preview: { port: 4376, strictPort: true },
});
