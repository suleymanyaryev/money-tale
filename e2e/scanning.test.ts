import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Page, TestInfo } from '@playwright/test'
import { expect, setEndpoint, test, type ScanEndpoint } from './endpoint'
import { choose, command, download } from './files'
import { expectWallets, prefix } from './keys'
import { continueWithTmt, openMain, type AppServer } from './server'

/** 96 by 160 when upright, in four colours. Stored on its side, with the turn in the HEIC and in its EXIF data. */
const turnedPhoto = fileURLToPath(new URL('turned-photo.heic', import.meta.url))

/** The size of an image and the strongest colours near its corners, row by row. */
const drawn = (page: Page, url: string) =>
  page.evaluate(async (dataUrl) => {
    const image = document.createElement('img')
    image.src = dataUrl
    await image.decode()
    const { width, height } = image
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const colourAt = (x: number, y: number) =>
      ['red', 'green', 'blue']
        .filter((_, part) => context.getImageData(x, y, 1, 1).data[part]! > 120)
        .join(' ')
    return {
      size: [width, height],
      corners: [
        colourAt(10, 10),
        colourAt(width - 10, 10),
        colourAt(10, height - 10),
        colourAt(width - 10, height - 10),
      ],
    }
  }, url)

const line = (printed_text: string, amount: string, extra: object = {}) => ({
  printed_text,
  quantity: null,
  unit: null,
  size: null,
  unit_price: null,
  discount: null,
  price_before_discount: null,
  amount,
  unsure: [],
  suggestion: null,
  ...extra,
})

const reading = (lines: object[], total: string) => ({
  shop: 'Ak gaya',
  date: null,
  total,
  lines,
  receipt_discount: null,
  unplaced: [],
  unsure: [],
})

const quickLine = (page: Page) => page.getByLabel('Quick line')
const proposed = (page: Page) => page.getByRole('grid', { name: 'Proposed rows' })
const proposedRow = (page: Page, item: string) =>
  proposed(page).getByRole('row', { name: new RegExp(`^${item}`) })
const marks = (page: Page) => proposed(page).getByText('check this')
const inScanDialog = (page: Page, name: string) =>
  page.getByRole('dialog', { name: 'Scan a receipt' }).getByRole('button', { name })
/** By keyboard: the dialog, the file chooser, then "Scan". */
const scan = async (page: Page, file: Parameters<typeof choose>[1]) => {
  await expect(quickLine(page)).toBeFocused()
  await scanWith(page, () => choose(page, file, () => page.keyboard.press('Enter')))
}

/** Opens the dialog, lists photos in it with `add`, and starts the scan. */
async function scanWith(page: Page, add: () => Promise<void>) {
  await prefix(page, 'm')
  await expect(inScanDialog(page, 'Choose files')).toBeFocused()
  await add()
  await expect(inScanDialog(page, 'Scan')).toBeFocused()
  await page.keyboard.press('Enter')
}

/** As a photo dragged in from a folder, which comes with no type. */
async function drop(page: Page, path: string) {
  const bytes = await readFile(path, 'base64')
  const dataTransfer = await page.evaluateHandle(
    ([encoded, name]) => {
      const photo = Uint8Array.from(atob(encoded), (char) => char.codePointAt(0)!)
      const transfer = new DataTransfer()
      transfer.items.add(new File([photo], name))
      return transfer
    },
    [bytes, basename(path)] as const,
  )
  const body = page.locator('body')
  await body.dispatchEvent('dragover', { dataTransfer })
  await body.dispatchEvent('drop', { dataTransfer })
}

async function drawJpeg(page: Page) {
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 300
    canvas.height = 600
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, 300, 600)
    return canvas.toDataURL('image/jpeg')
  })
  const buffer = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64')
  return { name: 'receipt.jpg', mimeType: 'image/jpeg', buffer }
}

async function addCash(page: Page) {
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Opening balance')).toBeFocused()
  await page.keyboard.type('100')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
}

/** A profile with 100 TMT in cash and a ready endpoint, on the Transactions page. */
async function start(page: Page, app: AppServer, endpoint: ScanEndpoint) {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addCash(page)
  await setEndpoint(page, endpoint)
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
}

/** The questions of the browser before the page is left. Each is answered with "Stay". */
function questionsOf(page: Page) {
  const asked: string[] = []
  page.on('dialog', (dialog) => {
    asked.push(dialog.type())
    void dialog.dismiss()
  })
  return asked
}

async function backUp(page: Page, info: TestInfo) {
  const { path, text } = await download(page, info, () => command(page, 'Back up now'))
  return { path, text, tables: (JSON.parse(text) as { tables: object }).tables }
}

test('scans a HEIC upright with no connection to the app, and loads the decoder only then', async ({
  page,
  app,
  endpoint,
  browserName,
}) => {
  endpoint.reading = reading([line('Milk 1L', '12.50')], '12.50')
  // Those of the page, and not of the service worker, which keeps every file for later.
  const asked: string[] = []
  page.on('request', (request) => {
    asked.push(request.url())
  })
  const decoderFiles = () => asked.filter((url) => /libheif|heic/.test(url))

  await page.goto(app.url)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await app.stop()
  await start(page, app, endpoint)
  expect(decoderFiles()).toEqual([])

  await scanWith(page, () => drop(page, turnedPhoto))
  await expect(page.getByRole('grid', { name: 'Proposed rows' })).toContainText('Milk 1L')
  expect(endpoint.scans).toHaveLength(1)
  const [photo] = endpoint.scans[0]!.messages[0]!.content as { image_url: { url: string } }[]
  expect(photo!.image_url.url).toMatch(/^data:image\/jpeg;/)
  expect(await drawn(page, photo!.image_url.url)).toEqual({
    size: [96, 160],
    corners: ['red', 'green', 'blue', 'red green blue'],
  })
  // Safari opens a HEIC by itself.
  expect(decoderFiles().length > 0).toBe(browserName === 'chromium')

  await page.goto(`${app.url}/libheif-licence.txt`)
  await expect(page.locator('body')).toContainText('GNU LESSER GENERAL PUBLIC LICENSE')
})

async function accept(page: Page) {
  // A proposal is not accepted in the first half second that it shows.
  const from = await page.evaluate(() => globalThis.performance.now())
  await page.waitForFunction((start) => globalThis.performance.now() - start > 500, from)
  await page.keyboard.press('ControlOrMeta+Enter')
}

test('scans, fixes and accepts a receipt by keyboard over a restart, and knows its lines the next time', async ({
  browserName,
  playwright,
  app,
  endpoint,
  allowOnlyOwnAddresses,
}, info) => {
  test.slow()
  const launch = async () => {
    const context = await playwright[browserName].launchPersistentContext(
      info.outputPath('scan-profile'),
      { channel: info.project.use.channel },
    )
    allowOnlyOwnAddresses(context)
    return context
  }
  let context = await launch()
  let page = context.pages()[0]!
  await page.goto(app.url)
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.evaluate(() => navigator.serviceWorker.ready)
  // From here every file comes from the service worker, which has to let the endpoint through.
  await app.stop()
  await start(page, app, endpoint)
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
  const receipt = await drawJpeg(page)

  // The first scan at a shop knows no line, so its row is marked.
  const milk = line('Milk 1L', '12.50', {
    suggestion: { item: null, product: null, category: 'Food & drink' },
  })
  endpoint.reading = reading([milk], '12.50')
  await scan(page, receipt)
  await expect(proposedRow(page, 'Create “Milk 1L”')).toContainText('12.50')
  await expect(marks(page)).toHaveCount(1)
  await accept(page)
  const open = page.getByRole('complementary', { name: 'Receipt' })
  await expect(open).toContainText('1 line')
  await expect(quickLine(page)).toBeFocused()

  // One row is known, and the other has an amount that was misread.
  const bread = line('COREK AK', '8.00', { quantity: '2', unit_price: '3.00' })
  endpoint.reading = reading([milk, bread], '18.50')
  await scan(page, receipt)
  await expect(proposedRow(page, 'Milk 1L')).toContainText('Food & drink')
  await expect(marks(page)).toHaveCount(1)
  await expect(proposed(page)).toContainText(
    'Quantity times unit price is 6.00, but 8.00 is printed.',
  )
  await expect(proposedRow(page, 'Milk 1L').getByRole('gridcell').first()).toBeFocused()
  await page.keyboard.press('Alt+m')
  const cells = proposedRow(page, 'Create “COREK AK”').getByRole('gridcell')
  await expect(cells.first()).toBeFocused()
  await page.keyboard.press('Backspace')
  await page.keyboard.type('Bread')
  await page.keyboard.press('Tab')
  const breadCells = proposedRow(page, 'Bread').getByRole('gridcell')
  await expect(breadCells.nth(1)).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(breadCells.nth(4)).toBeFocused()
  await page.keyboard.press('Backspace')
  await page.keyboard.type('6')
  // Accepted from the cell, which first keeps what is typed.
  await accept(page)
  await expect(proposed(page)).toBeHidden()
  await expect(open).toContainText('2 lines')
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await openMain(page)
  const saved = page.getByRole('complementary', { name: 'Receipt' })
  await expect(saved).toContainText('2 lines')
  await expect(saved.getByLabel('Shop')).toHaveValue('Ak gaya')
  await expect(saved.getByLabel('Printed total')).toHaveValue('18.50')
  await expectWallets(page, ['Cash 69.00 TMT'])

  // The same goods once more: both lines are known now.
  endpoint.reading = reading([milk, line('COREK AK', '6.00')], '18.50')
  await prefix(page, '3')
  await scan(page, receipt)
  await expect(proposedRow(page, 'Milk 1L')).toContainText('Food & drink')
  await expect(proposedRow(page, 'Bread')).toContainText('6.00')
  await expect(marks(page)).toHaveCount(0)
  await expect(page.getByText('A saved receipt has the same shop, date')).toBeVisible()
  await context.close()
})

test('asks before a refresh with a proposal open, and shows nothing of it in a second tab', async ({
  page,
  context,
  app,
  endpoint,
}) => {
  await start(page, app, endpoint)
  endpoint.reading = reading([line('Milk 1L', '12.50')], '12.50')
  await scan(page, await drawJpeg(page))
  await expect(proposed(page)).toBeVisible()
  // The browser asks only on a page that was used.
  await page.keyboard.press('ArrowRight')

  const second = await context.newPage()
  await second.goto(app.url)
  await openMain(second)
  await expect(quickLine(second)).toBeFocused()
  await expect(proposed(second)).toBeHidden()

  await page.bringToFront()
  const asked = questionsOf(page)
  await page.evaluate('void setTimeout(() => location.reload())')
  await expect.poll(() => asked).toEqual(['beforeunload'])
  await expect(proposed(page)).toBeVisible()
})

test('leaves no transaction, item or shop of a discarded scan, and sends no amount, person or note', async ({
  page,
  app,
  endpoint,
}, info) => {
  await start(page, app, endpoint)
  await page.keyboard.type('/food 77.31 @Oraz ; a private note')
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
  const before = await backUp(page, info)
  endpoint.reading = reading([line('Milk 1L', '12.50')], '12.50')
  await prefix(page, 'n')
  await scan(page, await drawJpeg(page))
  await expect(proposedRow(page, 'Create “Milk 1L”')).toBeVisible()
  const sent = JSON.stringify(endpoint.scans)
  expect(sent).toContain('Food & drink')
  expect(sent).not.toMatch(/77[.,]31|7731|Oraz|private note/)

  await command(page, 'Discard the scan')
  const question = page.getByRole('dialog', { name: 'Discard this scan?' })
  await expect(question.getByRole('button', { name: 'Keep it' })).toBeFocused()
  await question.getByRole('button', { name: 'Discard' }).press('Enter')
  await expect(proposed(page)).toBeHidden()
  await expect(quickLine(page)).toBeFocused()
  const after = await backUp(page, info)
  expect(after.tables).toEqual(before.tables)
  expect(after.text).not.toContain('a key')
})

const states = [
  {
    state: 'a running scan',
    holds: true,
    shown: (page: Page) => page.getByText('Reading the receipt'),
  },
  { state: 'an open proposal', holds: false, shown: proposed },
]
const ways = [
  {
    way: 'a restore',
    leave: async (page: Page, info: TestInfo, backup: string) => {
      await choose(page, backup, () => command(page, 'Restore a backup'))
      const restore = page.getByRole('dialog').getByRole('button', { name: 'Restore' })
      await download(page, info, () => restore.click())
    },
    shownAfter: quickLine,
  },
  {
    way: 'an exit',
    leave: (page: Page) => page.getByRole('button', { name: 'Exit Main', exact: true }).click(),
    shownAfter: (page: Page) => page.getByRole('heading', { name: 'Choose a profile' }),
  },
]
for (const { state, holds, shown } of states) {
  for (const { way, leave, shownAfter } of ways) {
    test(`drops ${state} with no question on ${way} in another tab`, async ({
      page,
      context,
      app,
      endpoint,
    }, info) => {
      test.slow()
      await start(page, app, endpoint)
      const second = await context.newPage()
      await second.goto(app.url)
      await openMain(second)
      await expect(quickLine(second)).toBeFocused()
      const backup = await backUp(second, info)

      await page.bringToFront()
      const asked = questionsOf(page)
      endpoint.reading = reading([line('Milk 1L', '12.50')], '12.50')
      endpoint.holds = holds
      await scan(page, await drawJpeg(page))
      await expect.poll(() => endpoint.scans.length).toBe(1)
      await expect(shown(page)).toBeVisible()

      const loaded = page.waitForEvent('load')
      await second.bringToFront()
      await leave(second, info, backup.path)
      await loaded
      await page.bringToFront()
      await expect(shownAfter(page)).toBeVisible()
      await expect(shown(page)).toBeHidden()
      expect(asked).toEqual([])
      await expect.poll(() => endpoint.ended).toBe(Number(holds))
    })
  }
}

// Opened by a click, it goes to the page in Safari, which gives no button the keyboard on a click.
test('gives the keyboard back to "Change" when the endpoint dialog closes', async ({
  page,
  app,
  endpoint,
}) => {
  await start(page, app, endpoint)
  await prefix(page, 's')
  const change = page.getByRole('button', { name: 'Change' })
  await change.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Scanning endpoint' })
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(change).toBeFocused()
})
