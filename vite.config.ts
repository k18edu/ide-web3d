import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/ide-web3d/'

export default defineConfig({
  base,
  build: {
    // The only chunk above 500 kB is Prettier's TypeScript grammar. It is
    // loaded only on an explicit format action and excluded from precache.
    chunkSizeWarningLimit: 900,
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [
        'favicon.svg',
        'icons/apple-touch-icon.png',
        'icons/pwa-192x192.png',
        'icons/pwa-512x512.png',
        'icons/pwa-maskable-192x192.png',
        'icons/pwa-maskable-512x512.png',
      ],
      manifest: {
        name: 'Web IDE',
        short_name: 'Web IDE',
        description: 'An offline-ready browser sandbox for building and editing projects.',
        theme_color: '#0b0f1c',
        background_color: '#0b0f1c',
        display: 'standalone',
        orientation: 'any',
        start_url: base,
        scope: base,
        categories: ['developer', 'productivity', 'utilities'],
        icons: [
          { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/pwa-maskable-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        importScripts: [`${base}push-listener.js`],
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{html,js,css,svg,woff2,wasm}'],
        // These tools are only needed after the user opens a preview or a
        // TypeScript-family file. Keeping them out of first-install precache
        // removes the multi-MB download gate while CacheFirst preserves them
        // for subsequent offline use.
        globIgnores: [
          '**/assets/project-runtime.worker-*.js',
          '**/assets/ts-language.worker-*.js',
          '**/assets/typescript-*.js',
        ],
        maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/(?:project-runtime\.worker-|ts-language\.worker-|typescript-).*\.js$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'on-demand-runtime-tools',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Version-pinned CDN assets (esbuild wasm, three.js, Babylon.js).
            // Loaded only when needed and cached after first use.
            urlPattern:
              /^https:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com)\/npm\/(?:three|babylonjs|babylonjs-loaders|babylonjs-gui|esbuild-wasm)@\d[^/]*\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cdn-on-demand-libs',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // cdn.babylonjs.com is a rolling, unversioned URL.
            urlPattern: /^https:\/\/cdn\.babylonjs\.com\//i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'cdn-babylonjs-rolling',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
          {
            urlPattern: /^https:\/\/font\.alnk\.cn\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'domestic-font-stylesheets',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'font-files', expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
})
