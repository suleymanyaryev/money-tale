import type { Page } from '@playwright/test'
import { expectWallets, prefix } from './keys'
import { createFirstProfile, expect, openMain, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const slip = (page: Page) => page.getByRole('complementary', { name: 'Receipt' })

async function addWallet(page: Page, name: string, opening: string) {
  await prefix(page, 'n')
  await page.keyboard.type(name)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Opening balance')).toBeFocused()
  await page.keyboard.type(opening)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

/** Types a line and presses Enter, then waits until the line is saved and the input is empty. */
async function enter(page: Page, line: string) {
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type(line)
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

/** Presses Tab once for each field of the slip and checks that it comes to it. */
async function tabThrough(page: Page, fields: string[]) {
  for (const field of fields) {
    await page.keyboard.press('Tab')
    await expect(slip(page).getByLabel(`Edit ${field}`)).toBeFocused()
  }
}

test('enters a receipt of twenty lines with no connection and no mouse, over a restart', async ({
  browserName,
  playwright,
  app,
}, info) => {
  const launch = () =>
    playwright[browserName].launchPersistentContext(info.outputPath('offline-profile'), {
      channel: info.project.use.channel,
    })
  let context = await launch()
  let page = context.pages()[0]!
  await page.goto(app.url)
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.evaluate(() => navigator.serviceWorker.ready)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await createFirstProfile(page)
  await expect(page.getByLabel(/^TMT/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await addWallet(page, 'Cash', '1000')
  await addWallet(page, 'Card', '500')
  await addWallet(page, 'Home', '2000')
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()

  // The header: a new shop, the wallet and a new tag.
  await prefix(page, 'r')
  await expect(slip(page).getByLabel('Edit shop name')).toBeFocused()
  await page.keyboard.type('Ak gaya')
  await tabThrough(page, ['date', 'wallet'])
  await expect(slip(page).getByLabel('Shop')).toHaveValue('Ak gaya')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Cash')
  await tabThrough(page, ['tags'])
  await page.keyboard.type('#home-ag')
  await tabThrough(page, ['people'])
  await expect(slip(page).getByLabel('Tags')).toHaveValue('#home-ag')

  await prefix(page, '3')
  for (let line = 1; line <= 18; line++) {
    await enter(page, `/food ${line}`)
  }
  await enter(page, '$card /taxi 20')
  await enter(page, '#-home-ag /train 30')
  await expect(page.getByRole('grid', { name: 'Just entered' }).getByRole('row')).toHaveCount(21)
  await expect(slip(page)).toContainText('20 lines')
  await expect(slip(page)).toContainText('221.00')
  await expectWallets(page, ['Cash 799.00 TMT', 'Card 480.00 TMT', 'Home 2,000.00 TMT'])

  await prefix(page, '2')
  await tabThrough(page, ['event', 'note', 'discount', 'printed total'])
  await page.keyboard.type('226')
  await page.keyboard.press('Enter')
  await expect(slip(page)).toContainText('5.00 missing')
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await openMain(page)
  await expect(slip(page).getByLabel('Shop')).toHaveValue('Ak gaya')
  await expect(slip(page).getByLabel('Printed total')).toHaveValue('226.00')
  await expect(slip(page)).toContainText('5.00 missing')
  await expect(quickLine(page)).toBeFocused()

  // The lines on Cash follow the header, and the one on Card stays there.
  await prefix(page, '2')
  await tabThrough(page, ['shop name', 'date', 'wallet'])
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Home')
  await tabThrough(page, ['tags'])
  await expectWallets(page, ['Cash 1,000.00 TMT', 'Card 480.00 TMT', 'Home 1,799.00 TMT'])

  await prefix(page, '2')
  await tabThrough(page, ['people', 'event', 'note', 'discount'])
  await page.keyboard.type('10%')
  await page.keyboard.press('Enter')
  await expect(page.getByText('10 % off 20 lines.')).toBeVisible()
  await expect(slip(page)).toContainText('198.90')
  await expect(slip(page)).toContainText('27.10 missing')

  // It closes while the sums differ, and the next line is a single one again.
  await prefix(page, 'r')
  await expect(slip(page)).toBeHidden()
  await expectWallets(page, ['Cash 1,000.00 TMT', 'Card 482.00 TMT', 'Home 1,819.10 TMT'])
  await prefix(page, '3')
  await enter(page, '/taxi 7')
  await expectWallets(page, ['Cash 993.00 TMT', 'Card 482.00 TMT', 'Home 1,819.10 TMT'])

  // One row in the day, which unfolds to its lines.
  const receipt = page.getByRole('button', { name: /^Ak gaya 20 lines −198.90 TMT/ })
  await prefix(page, '1')
  await expect(receipt).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /^Taxi #home-ag · Card −18.00 TMT/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Train Home −27.00 TMT/ })).toBeVisible()
  await context.close()
})

test('moves the slip with the width of the pane, and keeps what is typed', async ({
  page,
  app,
}) => {
  await page.setViewportSize({ width: 1920, height: 800 })
  await page.goto(app.url)
  await createFirstProfile(page)
  await page.getByLabel(/^TMT/).press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await addWallet(page, 'Cash', '100')
  await prefix(page, 't')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await prefix(page, 'r')
  await expect(slip(page).getByLabel('Edit shop name')).toBeFocused()
  await prefix(page, '3')
  await enter(page, '/food 12500000 @Ali_Orazow #home-ag ^Ramadan ; for the guests')
  const grid = page.getByRole('grid', { name: 'Just entered' })
  const isBeside = async () => {
    const [ofSlip, ofGrid] = [await slip(page).boundingBox(), await grid.boundingBox()]
    return ofSlip!.x + ofSlip!.width <= ofGrid!.x
  }
  const sideways = () =>
    grid.evaluate((table) => {
      const scroller = table.closest('[data-scroll-viewport]')!
      return scroller.scrollWidth - scroller.clientWidth
    })
  expect(await isBeside()).toBe(true)

  // A field of the slip.
  await prefix(page, '2')
  await tabThrough(page, ['date', 'wallet', 'tags', 'people', 'event', 'note'])
  await page.keyboard.type('big shop')
  for (const [width, beside] of [
    [1440, false],
    [1280, false],
    [1024, false],
    [1920, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 })
    await expect.poll(isBeside).toBe(beside)
    expect(await sideways()).toBe(0)
    await expect(slip(page).getByLabel('Edit note')).toBeFocused()
    await expect(slip(page).getByLabel('Edit note')).toHaveValue('big shop')
  }

  // The same way through the fields above the grid, and on to the grid.
  await page.setViewportSize({ width: 1280, height: 800 })
  await tabThrough(page, ['discount', 'printed total'])
  await page.keyboard.press('Tab')
  await expect(grid.locator('[data-col="0"]')).toBeFocused()
  await expect(slip(page).getByLabel('Note')).toHaveValue('big shop')
  await expect(grid.getByText('#home-ag ^Ramadan ; for the guests')).toBeVisible()
  const quickPane = await page.locator('[data-pane="3"]').boundingBox()
  const roomForLines = quickPane!.y - (await grid.locator('tbody').boundingBox())!.y
  expect(roomForLines).toBeGreaterThanOrEqual(8 * 40)

  // The sidebar gives its room to the pane, so the slip goes back beside the grid.
  await page.setViewportSize({ width: 1440, height: 800 })
  await expect.poll(isBeside).toBe(false)
  await page.getByRole('button', { name: 'Fold sidebar' }).click()
  await expect.poll(isBeside).toBe(true)
  expect(await sideways()).toBe(0)

  await prefix(page, 'r')
  await expect(slip(page)).toBeHidden()
})

test('fits a phone with a receipt open, in light and dark', async ({ page, app }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto(app.url)
  await createFirstProfile(page)
  await page.getByLabel(/^TMT/).press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await addWallet(page, 'Cash', '100')
  await prefix(page, 't')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await prefix(page, 'r')
  await expect(slip(page).getByLabel('Edit shop name')).toBeFocused()
  await prefix(page, '3')
  await enter(page, '/food 25')
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  for (const theme of ['Dark', 'Light']) {
    await prefix(page, 's')
    await page.getByLabel(theme).check()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme.toLowerCase())

    await prefix(page, 't')
    await prefix(page, 'n')
    await expect(slip(page)).toBeInViewport()
    // The grid scrolls here, so nothing in it is folded or shown as an icon alone.
    const category = page.getByRole('grid').getByText('Food & drink', { exact: true })
    expect((await category.boundingBox())!.width).toBeGreaterThan(20)
    expect(await overflow()).toBe(0)
    await page.getByRole('button', { name: 'Back to the list' }).click()
    await expect(page.getByRole('button', { name: /^Receipt 1 line, open/ })).toBeVisible()
    expect(await overflow()).toBe(0)
    await page.getByRole('button', { name: /^Food & drink Cash/ }).click()
    const value = page.getByRole('columnheader', { name: 'Value' })
    await expect(value).toBeVisible()
    expect((await value.boundingBox())!.width).toBeGreaterThan(150)
    expect(await overflow()).toBe(0)
  }
})
