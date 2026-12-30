import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  // Keep the production bundle unminified and unsplit to preserve deterministic
  // module initialization order while investigating the historical TDZ startup error.
  build: {
    minify: false,
    cssMinify: false,
    rolldownOptions: {
      output: { codeSplitting: false }
    }
  },
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: [
      'icon-192x192.png',
      'icon-512x512.png',
      'icon-512x512-maskable.png',
      'apple-touch-icon.png',
      'favicon.png',
      'favicon.ico'
    ],
    manifest: {
      name: 'KhataPro',
      short_name: 'KhataPro',
      description: 'Simple Hisaab, Har Roz',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#F7F6F2',
      theme_color: '#1B5E20',
      orientation: 'portrait',
      icons: [
        { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icon-512x512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    },
    workbox: {
      cacheId: 'khatapro-v27',
      navigateFallback: '/index.html',
      cleanupOutdatedCaches: true
    }
  })]
});