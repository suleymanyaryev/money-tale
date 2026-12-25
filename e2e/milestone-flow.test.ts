import type { Page } from '@playwright/test'
import { continueWithTmt, expect, test } from './server'

const order = (page: Page) => page.getByRole('list').getByRole('button').allTextContents()

test('runs the whole milestone with no connection and keeps it after a restart', async ({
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
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeVisible()
  // Offline support is ready once the service worker is active, before anything is saved.
  await page.evaluate(() => navigator.serviceWorker.ready)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await continueWithTmt(page)
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('Cash')
  await page.getByLabel('Opening balance').fill('10')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('Dollars')
  await page.getByLabel('Currency').click()
  await page.getByRole('option', { name: /^USD/ }).click()
  await page.getByLabel('Opening balance').fill('312.40')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Dollars' })).toBeVisible()

  await expect(page.getByLabel('Total')).toHaveText('10.00 TMT')
  await expect(page.getByText('USD not included, no rate.')).toBeVisible()

  await page.getByRole('link', { name: 'Add a rate' }).click()
  const usd = page.getByRole('form', { name: 'USD rate' })
  await usd.getByLabel('TMT for 1 USD').fill('19,5')
  await usd.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('1 USD = 19.5 TMT')).toBeVisible()

  await page.keyboard.press('Control+b')
  await page.keyboard.press('w')
  await expect(page.getByLabel('Total')).toHaveText('6,101.80 TMT')
  await expect(page.getByText(/not included/)).toBeHidden()
  await expect(page.getByRole('button', { name: /Dollars/ })).toContainText('6,091.80 TMT at 19.5')

  await page.getByRole('button', { name: /Dollars/ }).click()
  await page.getByRole('button', { name: 'Move up' }).click()
  await expect(page.getByRole('list').getByRole('button').first()).toContainText('Dollars')
  const before = await order(page)
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(`${app.url}/wallets`)
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeHidden()
  await expect(page.getByLabel('Total')).toHaveText('6,101.80 TMT')
  await expect.poll(() => order(page)).toEqual(before)
  await expect(page.getByRole('button', { name: /Dollars/ })).toContainText('312.40 USD')
  await context.close()
})
