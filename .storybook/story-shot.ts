import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'

// pnpm story:shot <part of a story id> [width]
// Saves a light and a dark picture of every story whose id has that part, and prints their paths.
const [part, width = '980'] = process.argv.slice(2)
if (!part) {
  throw new Error('Give a part of a story id, such as quick-line--marked')
}
interface StorybookPreview {
  currentRender?: { phase?: string }
}

const url = 'http://localhost:6117'
const storybook = spawn(
  join(import.meta.dirname, '../node_modules/.bin/storybook'),
  ['dev', '-p', '6117', '--ci', '--quiet'],
  {
    stdio: 'ignore',
  },
)

async function storyIds() {
  for (let tries = 0; tries < 120; tries++) {
    const answer = await fetch(`${url}/index.json`).catch(() => undefined)
    if (answer?.ok) {
      const { entries } = (await answer.json()) as { entries: Record<string, { type: string }> }
      return Object.keys(entries).filter(
        (id) => entries[id]!.type === 'story' && id.includes(part!),
      )
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('Storybook did not start')
}

try {
  const ids = await storyIds()
  const folder = join(tmpdir(), 'story-shot')
  await mkdir(folder, { recursive: true })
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
      const path = join(folder, `${id}-${theme}.png`)
      await page.screenshot({ path })
      console.log(path)
      await page.close()
    }
  }
  await browser.close()
  if (ids.length === 0) {
    console.log(`No story id has “${part}”`)
  }
} finally {
  storybook.kill()
}
