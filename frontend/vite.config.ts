import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'StockLens — Research & Clarity',
        short_name: 'StockLens',
        description: 'Real-time Indian stock research, 9-ratio fundamentals, news, and watchlists.',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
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
