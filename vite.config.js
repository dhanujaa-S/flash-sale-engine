import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    // Forward API calls to Express during local development.
    proxy: { '/api': { target: 'http://localhost:3001', rewrite: path => path.replace(/^\/api/, '') } }
  }
});
