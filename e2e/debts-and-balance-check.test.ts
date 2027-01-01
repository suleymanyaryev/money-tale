import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, openMain, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const balance = (page: Page) => page.getByLabel('Balance shown')
const cash = (page: Page) => page.getByRole('button', { name: /^cash/ })
const ali = (page: Page) => page.getByRole('button', { name: /^ali/ })

test('records a debt, settles it, counts a wallet and gives the correction a category, with no connection and no mouse', async ({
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
  await page.keyboard.type('cash')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Opening balance')).toBeFocused()
  await page.keyboard.type('1000')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'cash' })).toBeVisible()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type('/debt @ali')
  await page.keyboard.press('Tab')
  // The line ends with a space only once the name has been made and taken.
  await expect(quickLine(page)).toHaveValue('/debt @ali ')
  await page.keyboard.type('-500')
  await expect(page.getByText('ready, Enter saves')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
  await page.keyboard.type('/debt @ali +200')
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
  await expect(balance(page)).toHaveText('700.00 TMT')

  await prefix(page, 'w')
  const totals = page.getByRole('link', { name: /Owed to you/ })
  await expect(totals).toContainText('300.00 TMT')
  await prefix(page, 'd')
  await expect(ali(page)).toBeFocused()
  await expect(ali(page)).toContainText('owes you 300.00 TMT')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'ali', exact: true })).toBeFocused()
  await prefix(page, 'p')
  const amount = page.getByLabel('Amount, TMT')
  await expect(amount).toBeFocused()
  await expect(amount).toHaveValue('300.00')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Nothing owed', { exact: true })).toBeVisible()
  await expect(ali(page)).toBeHidden()

  await prefix(page, 'w')
  await expect(totals).toBeHidden()
  await expect(cash(page)).toContainText('1,000.00 TMT')
  await expect(cash(page)).toBeFocused()
  await prefix(page, 'm')
  await expect(page.getByLabel('Really in it')).toBeFocused()
  await page.keyboard.type('900+87.50')
  await expect(page.getByRole('form', { name: 'Count' }).getByRole('status')).toHaveText(
    '−12.50 TMT',
  )
  await page.keyboard.press('Enter')
  await expect(cash(page)).toContainText('987.50 TMT')
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await openMain(page)
  await expect(quickLine(page)).toBeFocused()
  await expect(balance(page)).toHaveText('987.50 TMT')
  await prefix(page, '1')
  const correction = page.getByRole('button', { name: /^Correction/ })
  await expect(async () => {
    await page.keyboard.press('k')
    await expect(correction).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  const category = details
    .getByRole('row', { name: /^Category/ })
    .getByRole('gridcell')
    .first()
  // The pane shows the row before it until the correction is read.
  await expect(category).toContainText('Correction')
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  await page.keyboard.press('j')
  await expect(category).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Edit category')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('taxi')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /^Taxi.*−12.50 TMT/ })).toBeVisible()
  await expect(correction).toBeHidden()
  await expect(balance(page)).toHaveText('987.50 TMT')
  await context.close()
})
