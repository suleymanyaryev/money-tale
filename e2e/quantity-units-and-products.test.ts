import type { Locator, Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, openMain, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const readsAs = (page: Page) => page.getByRole('region', { name: 'Reads as' })
const persilRow = (page: Page) =>
  page.getByRole('button', { name: /^persil 3kg 2 pack \(3 kg\) Cash −370.00 TMT/ })
const picked = (page: Page) =>
  page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { selected: true })

/** Presses the key until the element has the keyboard, and fails when it never comes there. */
async function pressUntilFocused(page: Page, key: string, element: Locator) {
  await expect(element).toBeVisible()
  await expect(async () => {
    await page.keyboard.press(key)
    await expect(element).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
}

/** Takes "Create …" with Tab, and waits until the line reads the new name. */
async function takeCreate(page: Page, left: string) {
  await page.keyboard.press('Tab')
  await expect(quickLine(page)).toHaveValue(left)
  await expect(quickLine(page)).toBeFocused()
  await expect(page.getByText(/No unit/)).toHaveCount(0)
  await expect(readsAs(page).getByTitle('new', { exact: true })).toHaveCount(0)
}

/** Presses Enter, then waits until the line is saved and the input is empty. */
async function enter(page: Page) {
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

test('buys by weight and by the pack, shows the last price after a restart and moves a product, with no connection and no mouse', async ({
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
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()

  // By weight: the amount is worked out from the price of a kilogram.
  await page.keyboard.type('potato')
  await takeCreate(page, 'potato ')
  await page.keyboard.type('x1.21 kg *9.62')
  await expect(readsAs(page)).toContainText('11.64')
  await enter(page)
  await expect(page.getByRole('button', { name: /^potato 1.21 kg Cash −11.64 TMT/ })).toBeVisible()

  // By the pack: a new product under a new item, and a new unit.
  await page.keyboard.type('persil 3kg')
  await page.keyboard.press('ArrowUp')
  await expect(picked(page)).toHaveText('Create product “persil 3kg” of …')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Item of “persil 3kg”')).toBeFocused()
  await page.keyboard.type('washing powder')
  await takeCreate(page, 'persil 3kg ')
  await page.keyboard.type('x2 pack')
  await takeCreate(page, 'persil 3kg x2 pack ')
  await page.keyboard.type('(3 kg) 370')
  await enter(page)
  await expect(persilRow(page)).toBeVisible()

  // The item the product moves to later.
  await page.keyboard.type('detergent')
  await takeCreate(page, 'detergent ')
  await page.keyboard.type('20')
  await enter(page)
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await openMain(page)
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type('potato ')
  await expect(page.getByText(/^last 9\.62\/kg, \d+ \w+$/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(quickLine(page)).toHaveValue('')

  await prefix(page, 'i')
  await pressUntilFocused(page, 'ArrowDown', page.getByRole('button', { name: /^washing powder/ }))
  await page.keyboard.press('Enter')
  await pressUntilFocused(page, 'Tab', page.getByRole('button', { name: 'Move persil 3kg' }))
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Move “persil 3kg” to')).toBeFocused()
  await page.keyboard.type('deter')
  await page.keyboard.press('Enter')
  await expect(page.getByText('“persil 3kg” moved to “detergent”.')).toBeVisible()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, '1')
  await pressUntilFocused(page, 'ArrowDown', persilRow(page))
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('row', { name: /^Item detergent/ })).toBeVisible()
  await expect(details.getByRole('row', { name: /^Product persil 3kg/ })).toBeVisible()
  await context.close()
})
