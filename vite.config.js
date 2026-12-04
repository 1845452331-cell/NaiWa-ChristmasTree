import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    assetsDir: ''
  },
  server: {
    port: 5174,
    host: true
  }
});
