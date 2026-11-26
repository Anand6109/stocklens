import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': `${import.meta.dirname}/src`,
    },
  },
  server: {
    proxy: {
      '/api/research': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
      '/api/metrics': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
      '/api/auth': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
      '/api/watchlist': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
    },
  },
});
