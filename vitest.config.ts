import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

/** Every story runs in real Chrome with its accessibility checks, once per theme (see .storybook/preview.tsx). */
const storyProject = (theme: 'light' | 'dark') => ({
  extends: './.storybook/vite.config.ts',
  plugins: [storybookTest({ configDir: fileURLToPath(new URL('.storybook', import.meta.url)) })],
  test: {
    name: `stories-${theme}`,
    env: { STORYBOOK_THEME: theme },
    browser: {
      enabled: true,
      headless: true,
      // The installed Google Chrome, as in playwright.config.ts. No browser is downloaded.
      provider: playwright({ launchOptions: { channel: 'chrome' } }),
      instances: [{ browser: 'chromium' as const }],
    },
  },
})

export default defineConfig({
  test: {
    projects: [
      {
        extends: './vite.config.ts',
        test: { name: 'unit', environment: 'happy-dom', include: ['src/**/*.test.{ts,tsx}'] },
      },
      storyProject('light'),
      storyProject('dark'),
    ],
  },
})
