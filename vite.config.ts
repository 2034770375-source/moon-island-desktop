import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 4173,
  },
  build: {
    assetsInlineLimit: 4096,
  },
});
