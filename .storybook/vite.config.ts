import { fileURLToPath } from 'node:url'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Vite config for Storybook and the story tests, used instead of the app's vite.config.ts.
 * It leaves out the PWA plugin (no service worker) and the router plugin (it rewrites src/routeTree.gen.ts).
 */
export default defineConfig({
  // Not the real version, so a release does not change the pictures of the stories.
  define: { __APP_VERSION__: JSON.stringify('1.0.0') },
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
})
