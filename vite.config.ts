import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/ide-web3d/'

/** Keep the embedded static showcase site free of nested git metadata. */
function stripShowcaseGitMetadata() {
  return {
    name: 'strip-showcase-git-metadata',
    apply: 'build' as const,
    closeBundle() {
      for (const folder of ['.git', '.github']) {
        rmSync(resolve(process.cwd(), 'dist/showcase', folder), { recursive: true, force: true })
      }
    },
  }
}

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
    stripShowcaseGitMetadata(),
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
        navigateFallbackDenylist: [new RegExp(`^${base}showcase/`)],
        // Precache only the app shell and the editor used on first paint.
        // Course files, language grammars, formatters, extra fonts and runtime
        // workers are fetched on demand and retained by the CacheFirst rules
        // below. This keeps the first-visit GitHub Pages download small while
        // preserving offline access to everything the user actually opens.
        globPatterns: [
          '*.html',
          'favicon.svg',
          'logo.svg',
          'icons/*.png',
          'push-listener.js',
          'assets/index-*.js',
          'assets/index-*.css',
          'assets/CodeEditor-*.js',
          'assets/*-latin-wght-normal-*.woff2',
        ],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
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
            // Same-origin Vite hashed chunks and course text: immutable after
            // build, so CacheFirst avoids repeat requests to GitHub Pages.
            urlPattern: /\/assets\/|\/(?:course|example)\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'app-on-demand-assets',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // Version-pinned CDN assets (esbuild wasm, three.js, Babylon.js).
            // Loaded only when needed and cached after first use.
            urlPattern:
              /^https:\/\/(?:cdn\.jsdelivr\.net|unpkg\.com)\/npm\/(?:@babylonjs\/[\w-]+|three|babylonjs|babylonjs-loaders|babylonjs-gui|esbuild-wasm)@\d[^/]*\//i,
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
        ],
      },
    }),
  ],
})
