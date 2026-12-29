import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

// pnpm story:shot <part of a story id> [width] [folder of an earlier run]
// Saves a light and a dark picture of every story whose id has that part, and prints their paths.
// Dashes do not count. With the folder of an earlier run at the same width, it says of each picture
// whether it is the same, differs or is new.
const [part, width = '1280', earlier] = process.argv.slice(2)
if (!part) {
  throw new Error('Give a part of a story id, such as quick-line--marked')
}
interface StorybookPreview {
  currentRender?: { phase?: string }
}

async function freePort() {
  const server = createServer().listen(0)
  await once(server, 'listening')
  const { port } = server.address() as AddressInfo
  server.close()
  await once(server, 'close')
  return String(port)
}

// Its own port and folder, since another worktree may take pictures of its own code at the same time.
const port = await freePort()
const url = `http://localhost:${port}`
const storybook = spawn(
  join(import.meta.dirname, '../node_modules/.bin/storybook'),
  ['dev', '-p', port, '--exact-port', '--ci', '--quiet'],
  {
    stdio: 'ignore',
  },
)

const withoutDashes = (id: string) => id.replaceAll('-', '')

async function comparedWithEarlier(name: string, picture: Buffer) {
  const before = await readFile(join(earlier!, name)).catch(() => undefined)
  if (!before) {
    return 'new'
  }
  return before.equals(picture) ? 'same' : 'differs'
}

async function storyIds() {
  for (let tries = 0; tries < 120; tries++) {
    const answer = await fetch(`${url}/index.json`).catch(() => undefined)
    if (answer?.ok) {
      const { entries } = (await answer.json()) as { entries: Record<string, { type: string }> }
      return Object.keys(entries).filter(
        (id) => entries[id]!.type === 'story' && withoutDashes(id).includes(withoutDashes(part!)),
      )
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('Storybook did not start')
}

try {
  const ids = await storyIds()
  if (ids.length === 0) {
    throw new Error(`No story id has “${part}”`)
  }
  const folder = await mkdtemp(join(tmpdir(), 'story-shot-'))
  // Playwright's own Chromium is not installed here; the story tests use Chrome too.
  const browser = await chromium.launch({ channel: 'chrome' })
  for (const id of ids) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width: Number(width), height: 700 },
        deviceScaleFactor: 2,
      })
      await page.goto(`${url}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`)
      // The play function of the story runs after the first render.
      await page.waitForFunction(() => {
        const preview = (globalThis as { __STORYBOOK_PREVIEW__?: StorybookPreview })
          .__STORYBOOK_PREVIEW__
        return ['finished', 'errored'].includes(preview?.currentRender?.phase ?? '')
      })
      const name = `${id}-${theme}.png`
      const path = join(folder, name)
      const picture = await page.screenshot({ path })
      console.log(earlier ? `${await comparedWithEarlier(name, picture)} ${path}` : path)
      await page.close()
    }
  }
  await browser.close()
} finally {
  storybook.kill()
}
