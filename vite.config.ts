import { fileURLToPath } from 'node:url'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

export default defineConfig(({ mode }) => ({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: { alias: { '@': fileURLToPath(new URL('src', import.meta.url)) } },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    // The desktop app brings its files with it, so it has nothing to install or to update by itself.
    mode !== 'desktop' &&
      VitePWA({
        // The new version waits until the user accepts it. Registration lives in src/features/pwa/utils/update.ts.
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          name: 'Money Tale',
          short_name: 'Money Tale',
          description: 'Personal finance tracker that works offline',
          id: '/',
          start_url: '/',
          display: 'standalone',
          background_color: '#F6EFE1',
          theme_color: '#F6EFE1',
          icons: [
            { src: '/icons/app-icon-rounded-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/app-icon-rounded-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: '/icons/app-icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
          // SQLite builds for storage modes and encryption we don't use (see src/db/database.ts).
          globIgnores: ['**/*wa-sqlite-async-*.wasm', '**/mc-wa-sqlite-*.wasm'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          cleanupOutdatedCaches: true,
        },
      }),
  ],
  // PowerSync ships web workers and WASM that break when Vite pre-bundles them.
  optimizeDeps: { exclude: ['@powersync/web'] },
  worker: { format: 'es' },
}))
