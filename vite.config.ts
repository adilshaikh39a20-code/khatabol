import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',includeAssets:['icon.svg'],manifest:{name:'KhataPro',short_name:'KhataPro',description:'Simple Hisaab, Har Roz',start_url:'/',scope:'/',display:'standalone',background_color:'#F7F6F2',theme_color:'#2E7D32',orientation:'portrait',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any maskable'}]},workbox:{navigateFallback:'/index.html',cleanupOutdatedCaches:true}})]});