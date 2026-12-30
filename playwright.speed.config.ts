import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/** `pnpm build && pnpm speed`: times the built app with 20,000 transactions. Not part of `pnpm check`. */
export default defineConfig({
  ...base,
  testMatch: '*.speed.ts',
  globalSetup: './e2e/speed-setup.ts',
  // One browser at a time, as two would slow each other down.
  workers: 1,
  timeout: 20 * 60 * 1000,
  use: { trace: 'off' },
  projects: base.projects!.filter(({ name }) => name === 'chrome'),
})
