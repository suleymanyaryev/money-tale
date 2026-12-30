import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

/** Every story runs in real Chrome with its accessibility checks, once per theme (see .storybook/preview.tsx). */
const storyProject = (theme: 'light' | 'dark') => ({
  extends: './.storybook/vite.config.ts',
  plugins: [storybookTest({ configDir: fileURLToPath(new URL('.storybook', import.meta.url)) })],
  // Vite looks for dependencies only when it has no cache. A story that is the first to use one
  // makes it reload in the middle of a run with an older cache, and tests fail.
  optimizeDeps: { force: true },
  test: {
    name: `stories-${theme}`,
    env: { STORYBOOK_THEME: theme },
    // Several agents run the checks at once on one laptop, and each worker is a Chrome page of its own.
    maxWorkers: 2,
    // Vitest refuses projects with different worker limits in one group. This lets a run without
    // `--project` take a folder that has both tests and stories.
    sequence: { groupOrder: 1 },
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
        test: {
          name: 'unit',
          environment: 'happy-dom',
          // In UTC the day of the device and the UTC day never differ. src/bun-test-setup.ts sets the same.
          env: { TZ: 'Asia/Ashgabat' },
          setupFiles: ['./src/fixed-date.ts'],
          include: ['{src,scripts}/**/*.test.{ts,tsx}'],
          // More workers take more memory and are no faster.
          maxWorkers: 4,
        },
      },
      storyProject('light'),
      storyProject('dark'),
    ],
  },
})
