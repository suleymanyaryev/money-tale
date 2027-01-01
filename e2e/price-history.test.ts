import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const purchases = (page: Page) =>
  page.getByRole('list', { name: 'Purchases' }).getByRole('listitem')
/** The last, the lowest and the highest, each with where it was. */
const prices = (page: Page) => page.getByRole('term').locator('..')

/** Takes "Create …" with Tab, and waits until the line reads the new name. */
async function takeCreate(page: Page, left: string) {
  await page.keyboard.press('Tab')
  await expect(quickLine(page)).toHaveValue(left)
  await expect(quickLine(page)).toBeFocused()
}

async function save(page: Page) {
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

test('compares what one item cost at two shops, with no connection and no mouse', async ({
  browserName,
  playwright,
  app,
}, info) => {
  const context = await playwright[browserName].launchPersistentContext(
    info.outputPath('offline-profile'),
    { channel: info.project.use.channel },
  )
  const page = context.pages()[0]!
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

  await page.keyboard.type('cola')
  await takeCreate(page, 'cola ')
  await page.keyboard.type('x4 bottle')
  await takeCreate(page, 'cola x4 bottle ')
  await page.keyboard.type('(0.5 l) 20 shop:Kamil')
  await takeCreate(page, 'cola x4 bottle (0.5 l) 20 shop:Kamil ')
  await save(page)
  await page.keyboard.type('cola x1.5 l 12 shop:Altyn')
  await takeCreate(page, 'cola x1.5 l 12 shop:Altyn ')
  await save(page)

  await prefix(page, '1')
  await expect(page.getByRole('button', { name: /^cola 1.5 l/ })).toBeVisible()
  // The line entered last is first in its day, so this goes to the first one entered.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Control+b')
  // The key works once the row is read, which its pill shows.
  await expect(page.getByRole('link', { name: 'Price history' })).toHaveText(/H$/)
  await page.keyboard.press('h')

  await expect(page.getByRole('heading', { name: 'cola' })).toBeVisible()
  await expect(purchases(page)).toHaveText([
    /Altyn.*x1\.5 l.* 8\.00 TMT\/l/,
    /Kamil.*x4 bottle \(0\.5 l\).* 10\.00 TMT\/l/,
  ])
  await expect(purchases(page).first().getByRole('button')).toBeFocused()
  await expect(prices(page)).toHaveText([
    /^Last8\.00 TMT\/l.*Altyn/,
    /^Lowest8\.00 TMT\/l.*Altyn/,
    /^Highest10\.00 TMT\/l.*Kamil/,
  ])
  await expect(page.getByRole('application', { name: /^The paid price in TMT\/l/ })).toBeVisible()

  // The chart is a stop between the list and the picker.
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('application')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  const shop = page.getByRole('combobox', { name: 'Shop' })
  await expect(shop).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('option')).toHaveText(['All shops', 'Altyn', 'Kamil'])
  await page.keyboard.type('Kamil')
  await expect(page.getByRole('option', { name: 'Kamil' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(shop).toHaveText('Kamil')
  await expect(purchases(page)).toHaveText([/Kamil.* 10\.00 TMT\/l/])
  await expect(prices(page)).toHaveText([/^Last10\.00/, /^Lowest10\.00/, /^Highest10\.00/])

  await expect(shop).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^cola 4 bottle/ })).toBeFocused()

  await context.close()
})
