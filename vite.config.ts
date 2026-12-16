import { defineConfig } from 'vite';

// Served from https://<owner>.github.io/buzz-buzz-buzz/ on GitHub Pages.
export default defineConfig({
  base: './',
  server: { host: true },
});
