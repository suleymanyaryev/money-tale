/* A picture is taken once the page has settled, which nothing on it announces. */
/* eslint-disable playwright/no-wait-for-timeout, sonarjs/no-fixed-wait-in-tests */
import { existsSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { openFilledApp } from './filled-app'
import { startServer } from './server'

// pnpm app:shot <address> [width]
// Saves a light and a dark picture of a page of the built app, filled with 20,000 transactions, and
// prints their paths. The address is what stands after the host, such as '/lists' or '/?category=…'.
const [address, width = '1360'] = process.argv.slice(2)
if (!address?.startsWith('/')) {
  throw new Error("Give the address of a page, such as '/lists'")
}
if (!existsSync('dist/index.html')) {
  throw new Error('There is no built app. Run `pnpm build` first')
}

const folder = await mkdtemp(join(tmpdir(), 'app-shot-'))
const app = await startServer()
// The database needs a normal browser profile, as in the end-to-end tests.
const context = await chromium.launchPersistentContext(join(folder, 'profile'), {
  channel: 'chrome',
})
try {
  const page = await context.newPage()
  await openFilledApp(page, app.url, join(folder, 'filled.db'))
  await page.setViewportSize({ width: Number(width), height: 900 })
  await page.goto(`${app.url}${address}`)
  // Long enough for the slowest reads of this much data.
  await page.waitForTimeout(4000)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await page.waitForTimeout(500)
    const path = join(folder, `${colorScheme}-${width}.png`)
    await page.screenshot({ path })
    console.log(path)
  }
} finally {
  await context.close()
  await app.stop()
}
