import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  // Keep the Android WebView bundle unminified: avoids minifier-induced TDZ
  // regressions in generated short identifiers and keeps one ordered entry bundle.
  build: {
    minify: false,
    cssMinify: false,
    rollupOptions: {
      output: { inlineDynamicImports: true }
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
      cacheId: 'khatapro-v26',
      navigateFallback: '/index.html',
      cleanupOutdatedCaches: true
    }
  })]
});