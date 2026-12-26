import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so the build works from any folder
  build: { chunkSizeWarningLimit: 2000 },
});
