import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Vite config for Storybook and the story tests, used instead of the app's vite.config.ts.
 * It leaves out the PWA plugin (no service worker) and the router plugin (it rewrites src/routeTree.gen.ts).
 */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  plugins: [react(), tailwindcss()],
})
