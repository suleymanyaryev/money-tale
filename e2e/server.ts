import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'

const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
}

export interface AppServer {
  url: string
  /** Makes browsers see a new release the next time they check. */
  release(): void
  /** Lets a browser keep a page whole for Back, which a page served with `no-store` is not. */
  letPagesBeKept(): void
  /** Stops answering, as if the connection or the host were gone. */
  stop(): Promise<void>
}

export async function startServer(): Promise<AppServer> {
  let version = 1
  let caching = 'no-store'
  const serve = async (request: IncomingMessage, response: ServerResponse) => {
    const path = normalize(new URL(request.url!, 'http://localhost').pathname)
    const send = (body: Buffer | string, file: string) =>
      response
        .writeHead(200, {
          'content-type': types[extname(file)] ?? 'application/octet-stream',
          'cache-control': caching,
        })
        .end(body)
    try {
      const body = await readFile(join('dist', path === '/' ? 'index.html' : path))
      send(
        path === '/sw.js' ? `${body.toString()}\n// release ${version}` : body,
        path === '/' ? 'index.html' : path,
      )
    } catch {
      if (extname(path)) {
        response.writeHead(404).end()
      } else {
        send(await readFile('dist/index.html'), 'index.html')
      }
    }
  }
  const server = createServer((request, response) => void serve(request, response))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    // WebKit keeps OPFS (the database) outside the test profile, per origin. A port that an earlier
    // test had would start with that test's data, so the host name is new too.
    url: `http://${randomUUID()}.localhost:${(server.address() as AddressInfo).port}`,
    release: () => {
      version++
    },
    letPagesBeKept: () => {
      caching = 'no-cache'
    },
    stop: () =>
      new Promise((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      }),
  }
}

/**
 * Every test gets its own server, so each has its own origin and can go offline alone.
 * Tests use a normal browser profile, because Safari blocks this storage in private windows,
 * which is what Playwright opens by default.
 */
export const test = base.extend<{ app: AppServer }>({
  app: async ({}, provide) => {
    const server = await startServer()
    await provide(server)
    await server.stop()
  },
  context: async ({ playwright, browserName }, provide, info) => {
    const context = await playwright[browserName].launchPersistentContext(
      info.outputPath('profile'),
      { channel: info.project.use.channel },
    )
    await provide(context)
    await context.close()
  },
})

export { expect } from '@playwright/test'

/** Opening a profile starts the page over, so a step after it would race the reload without this. */
async function enterProfile(page: Page) {
  const reloaded = page.waitForEvent('load')
  await page.keyboard.press('Enter')
  await reloaded
}

/** Enter then creates the profile, as the focus is on the box. */
export async function tickNoPassword(page: Page) {
  await page.getByRole('checkbox', { name: 'No password' }).check()
  await expect(page.getByLabel('Password again')).toBeHidden()
}

/** Where there is no profile yet, one is asked for first, with its name filled in. */
export async function createFirstProfile(page: Page) {
  await expect(page.getByLabel('Name')).toBeFocused()
  await tickNoPassword(page)
  await enterProfile(page)
}

/** A new tab, or a restarted browser, starts at the profile choice. */
export async function openMain(page: Page) {
  await expect(page.getByRole('button', { name: 'Main', exact: true })).toBeFocused()
  await enterProfile(page)
}

/**
 * Makes the first profile, answers the first start question with the main currency chosen already,
 * and waits for Wallets.
 */
export async function continueWithTmt(page: Page) {
  await createFirstProfile(page)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
}
