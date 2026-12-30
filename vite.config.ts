import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon.svg', 'icon-maskable.svg'],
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
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        { src: '/icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }
      ]
    },
    workbox: {
      cacheId: 'khatapro-v2',
      navigateFallback: '/index.html',
      cleanupOutdatedCaches: true
    }
  })]
});