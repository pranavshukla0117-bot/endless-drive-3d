import { defineConfig } from 'vite';
export default defineConfig({
  base: './', // relative paths: works on GitHub Pages sub-folders
  build: { chunkSizeWarningLimit: 900 },
});
