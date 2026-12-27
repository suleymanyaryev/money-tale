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
            // at each start. Playwright empties this one before a run, so they do not pile up. Each
            // worker has its own: two that start in an empty one at once each write the salt that
            // finds the data, and a browser that restarts then finds none.
            CFFIXED_USER_HOME: fileURLToPath(
              new URL(
                `test-results/webkit-home-${process.env.TEST_PARALLEL_INDEX}`,
                import.meta.url,
              ),
            ),
          },
        },
      },
    },
  ],
})
