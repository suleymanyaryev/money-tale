/* The waits are part of the measuring: the pace of typing, and a page left alone until it is quiet. */
/* eslint-disable playwright/no-wait-for-timeout, sonarjs/no-fixed-wait-in-tests */
/* What `evaluate` takes runs in the page, which has the globals of a browser. */
/* eslint-disable unicorn/isolated-functions */
import { writeFile, readFile } from 'node:fs/promises'
import { loadavg } from 'node:os'
import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { continueWithTmt, expect, test } from './server'
import { fillDatabase } from './speed-data'

const repeats = Number(process.env.REPEATS ?? 15)

interface ProfileList {
  profiles: { file: string }[]
}

/** The database is a plain file, and no page of the app may have it open. */
async function fill(page: Page, url: string, path: string) {
  await page.goto(`${url}/icons/app-icon-rounded-192.png`)
  const file = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('profiles')!) as ProfileList).profiles[0]!.file,
  )
  const made = await page.evaluate(async (name) => {
    const root = await navigator.storage.getDirectory()
    const handle = await root.getFileHandle(name)
    const stored = await handle.getFile()
    return [...new Uint8Array(await stored.arrayBuffer())]
  }, file)
  await writeFile(path, Buffer.from(made))
  const database = fillDatabase(path, new Date().toLocaleDateString('en-CA'))
  database.close()
  const filled = await readFile(path, 'base64')
  await page.evaluate(
    async ({ name, filled }) => {
      const root = await navigator.storage.getDirectory()
      const handle = await root.getFileHandle(name)
      const content = await fetch(`data:;base64,${filled}`)
      await content.body!.pipeTo(await handle.createWritable())
    },
    { name: file, filled },
  )
}

const list = (page: Page) => page.getByRole('region', { name: 'Transactions', exact: true })

/**
 * Milliseconds from the last key to the frame that shows the last change of the page.
 * The key's time is the browser's own, so waiting for a busy page counts.
 */
async function timed(page: Page, act: () => Promise<unknown>) {
  const timer = await page.evaluateHandle(() => {
    const times = { key: 0, shown: 0, stop }
    const onKey = (event: KeyboardEvent) => (times.key = event.timeStamp)
    const observer = new MutationObserver(() => {
      requestAnimationFrame(() => {
        // The first task after a frame runs once it is drawn.
        const { port1, port2 } = new MessageChannel()
        port1.addEventListener('message', () => (times.shown = performance.now()))
        port1.start()
        port2.postMessage(undefined)
      })
    })
    function stop() {
      observer.disconnect()
      document.removeEventListener('keydown', onKey, { capture: true })
    }
    document.addEventListener('keydown', onKey, { capture: true })
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    })
    return times
  })
  await act()
  await page.waitForFunction(
    ({ key, shown }) => shown > key && performance.now() - shown > 1500,
    timer,
  )
  return timer.evaluate(({ key, shown, stop }) => {
    stop()
    return shown - key
  })
}

const lines: string[] = []
function report(name: string, times: number[]) {
  const sorted = times.toSorted((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]!
  const over = times.filter((time) => time > 200).length
  lines.push(
    `| ${name} | ${median.toFixed(0)} | ${sorted.at(-1)!.toFixed(0)} | ${over} of ${times.length} | ${loadavg()[0]!.toFixed(1)} |`,
  )
}

async function repeat(name: string | (() => string), once: () => Promise<number>) {
  const times: number[] = []
  for (let run = 0; run < repeats; run++) {
    times.push(await once())
  }
  report(typeof name === 'string' ? name : name(), times)
}

test.beforeEach(async ({ page, app }, info) => {
  lines.length = 0
  await page.goto(app.url)
  await continueWithTmt(page)
  await fill(page, app.url, info.outputPath('filled.db'))
  await page.goto(app.url)
  await expect(list(page).getByRole('button').first()).toBeVisible()
  await page.waitForTimeout(2000)
})

test.afterEach(() => {
  console.log(
    [
      '| What | Median ms | Worst ms | Over 200 ms | Load |',
      '|---|---|---|---|---|',
      ...lines,
    ].join('\n'),
  )
})

test('a plain month', async ({ page }) => {
  // Two months back and forth, so the months are full ones.
  await prefix(page, '1')
  await page.keyboard.press('[')
  await page.waitForTimeout(1000)
  let back = false
  await repeat('Go to another month', async () => {
    back = !back
    await prefix(page, '1')
    return timed(page, () => page.keyboard.press(back ? '[' : ']'))
  })
  await prefix(page, '1')
  await repeat('Move down in a month', () => timed(page, () => page.keyboard.press('ArrowDown')))
  let down = false
  await repeat('Hold an arrow for 100 rows in a month', () => {
    down = !down
    return timed(page, () => hold(page, down ? 'ArrowDown' : 'ArrowUp'))
  })
  await repeat('Open the app on the month', async () => {
    await page.reload()
    const shown = await page.waitForFunction(
      () => document.querySelector('section[aria-label="Transactions"] li') && performance.now(),
    )
    return Number(await shown.jsonValue())
  })
  await expect(matches(page)).toBeHidden()
})

const verdict = (page: Page) => page.getByRole('region', { name: 'Verdict' })

/** The span is chosen with the arrow keys, as one of three radio buttons. */
async function changeSpan(page: Page, from: string, key: 'ArrowLeft' | 'ArrowRight') {
  await page.getByRole('radio', { name: from, exact: true }).focus()
  return timed(page, () => page.keyboard.press(key))
}

async function openReports(page: Page) {
  // The reads of the Transactions page, about two seconds long, are over once it has its list.
  await expect(list(page).getByRole('button').first()).toBeVisible()
  await page.waitForTimeout(1000)
  const time = await timed(page, () => prefix(page, 'f'))
  await expect(verdict(page)).toContainText('On the way to about')
  return time
}

test('a report', async ({ page, app }) => {
  await repeat('Open Reports for the first time, with its code', async () => {
    await page.goto(app.url)
    return openReports(page)
  })
  await repeat('Open Reports', async () => {
    await prefix(page, 't')
    return openReports(page)
  })

  await prefix(page, 'f')
  await expect(verdict(page)).toContainText('On the way to about')
  let back = false
  const step = () => {
    back = !back
    return timed(page, () => prefix(page, back ? '[' : ']'))
  }
  await repeat('Step a month', step)
  const categories = page.getByRole('region', { name: 'Categories' }).getByRole('listitem')
  await categories.first().getByRole('button', { pressed: false }).first().click()
  await expect(page.getByRole('region', { name: 'Category', exact: true })).toBeVisible()
  await page.waitForTimeout(1000)
  await repeat('Step a month with a category open', step)

  await changeSpan(page, 'Month', 'ArrowRight')
  let isAll = false
  await repeat('Change between Year and All time with a category open', () => {
    isAll = !isAll
    return isAll
      ? changeSpan(page, 'Year', 'ArrowRight')
      : changeSpan(page, 'All time', 'ArrowLeft')
  })
})

const matches = (page: Page) => list(page).getByText(/ match(es)?$/)

async function clearSearch(page: Page) {
  await prefix(page, '1')
  await expect(async () => {
    await page.keyboard.press('Escape')
    await expect(matches(page)).toBeHidden({ timeout: 300 })
  }).toPass()
  await page.waitForTimeout(300)
}

/** Letters that Playwright's keyboard does not have come with no keydown, so they are sent as Chrome gets them. */
async function type(page: Page, line: string) {
  const browser = await page.context().newCDPSession(page)
  for (const text of line) {
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: text, text })
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: text })
    await page.waitForTimeout(80)
  }
  await browser.detach()
}

/** The last key of each changes what matches, or the list would not change with it. */
const searches = [
  { name: 'Text', line: 'car' },
  { name: 'Text of two words', line: 'fresh ban' },
  { name: 'Text with other letters', line: 'до' },
  { name: 'One name, a parent category', line: '/Food_&_drink ' },
  { name: 'One name, a tag', line: '#home-ag ' },
  { name: 'Several filters together', line: '/Food_&_drink #home-ag >50 fr' },
  { name: 'Nearly everything, by amount', line: '>0.01 ' },
  { name: 'Half of everything, by text', line: 'a' },
]

test('finding', async ({ page }) => {
  for (const { name, line } of searches) {
    let found = ''
    await repeat(
      () => `${name} \`${line.trim()}\`, ${found}`,
      async () => {
        await prefix(page, '/')
        await expect(page.getByLabel('Search', { exact: true })).toBeFocused()
        const time = await timed(page, () => type(page, line))
        found = (await matches(page).textContent())!
        await clearSearch(page)
        return time
      },
    )
  }
})

async function hold(page: Page, key: string) {
  for (let row = 0; row < 100; row++) {
    await page.keyboard.down(key)
    await page.waitForTimeout(30)
  }
  await page.keyboard.up(key)
}

/** Of the next transaction, passing over the rows of receipts. */
async function chooseField(page: Page, name: string) {
  const row = page.getByRole('grid', { name: 'Fields' }).getByRole('row', { name })
  await expect(async () => {
    await page.keyboard.press('ArrowDown')
    await expect(row).toBeVisible({ timeout: 300 })
  }).toPass()
  await row.getByRole('gridcell').first().click()
}

test('working in a search', async ({ page }) => {
  for (const line of ['/Food_&_drink ', '>0.01 ']) {
    await prefix(page, '/')
    await type(page, line)
    await expect(matches(page)).toBeVisible()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(1500)
    const search = `\`${line.trim()}\`, ${await matches(page).textContent()}`
    await repeat(`Move down in ${search}`, () =>
      timed(page, () => page.keyboard.press('ArrowDown')),
    )
    await repeat(`Hold down for 100 rows in ${search}`, () =>
      timed(page, () => hold(page, 'ArrowDown')),
    )
    await chooseField(page, 'Note')
    let edit = 0
    await repeat(`Change a note in ${search}`, async () => {
      await page.keyboard.press('Enter')
      await expect(page.getByLabel('Edit note')).toBeFocused()
      await page.keyboard.press('ControlOrMeta+a')
      const note = `changed ${++edit}`
      await page.keyboard.type(note)
      const time = await timed(page, () => page.keyboard.press('Enter'))
      await expect(list(page)).toContainText(note)
      return time
    })
    await clearSearch(page)
  }

  await prefix(page, '/')
  await type(page, '/Food_&_drink ? ')
  await expect(matches(page)).toBeVisible()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1500)
  await repeat('Clear a mark in `/Food_&_drink ?`', async () => {
    await chooseField(page, 'To finish')
    const before = await matches(page).textContent()
    const time = await timed(page, () => page.keyboard.press('Enter'))
    await expect(matches(page)).not.toHaveText(before!)
    await page.keyboard.press('h')
    return time
  })
})
