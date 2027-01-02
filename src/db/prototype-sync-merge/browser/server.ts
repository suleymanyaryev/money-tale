// PROTOTYPE: serves page.ts with Vite and opens it in a real browser.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from '@playwright/test'
import { createServer } from 'vite'

export async function start(name: 'chromium' | 'webkit') {
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('.', import.meta.url)),
    cacheDir: '/private/tmp/claude-501/proto-sync-vite',
    logLevel: 'error',
    server: { port: 0, fs: { allow: [process.cwd()] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../../..', import.meta.url)) } },
    optimizeDeps: { exclude: ['@powersync/web'] },
    worker: { format: 'es' },
  })
  await server.listen()
  const url = server.resolvedUrls!.local[0]!
  // WebKit keeps no files of a page in a private window, so it gets a profile folder.
  const folder = mkdtempSync(`${tmpdir()}/proto-webkit-`)
  const persistent = name === 'webkit' ? await webkit.launchPersistentContext(folder, { env: { ...process.env, CFFIXED_USER_HOME: folder } as Record<string, string> }) : undefined
  const browser = persistent ?? await chromium.launch({ channel: 'chrome' })
  const context = 'newContext' in browser ? await browser.newContext() : browser
  const open = async () => {
    const page = await context.newPage()
    page.on('pageerror', (error) => console.log('PAGE ERROR', error.message))
    await page.goto(url)
    await page.waitForFunction(() => 'proto' in window)
    return page
  }
  return {
    url,
    browser,
    open,
    page: await open(),
    stop: async () => {
      await browser.close()
      await server.close()
    },
  }
}
