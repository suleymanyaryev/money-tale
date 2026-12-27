import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

/** Runs against the built app, since offline support only exists there. Build first: `pnpm build`. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        launchOptions: {
          env: {
            ...process.env,
            // WebKit keeps every origin in the home folder, not in the profile, and reads them all
            // at each start. Playwright empties this one before a run, so they do not pile up.
            CFFIXED_USER_HOME: fileURLToPath(new URL('test-results/webkit-home', import.meta.url)),
          },
        },
      },
    },
  ],
})
