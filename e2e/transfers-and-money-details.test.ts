import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { expect, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const wallets = (page: Page) => page.getByLabel('Wallet shown')
const transfer = (page: Page) => page.getByRole('button', { name: /^usd → cash/ })
const day = (page: Page, name: RegExp) => page.getByRole('region', { name })

/** The calendar day as the app writes it, the given number of days from today. */
function dayFromToday(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

async function addWallet(page: Page, name: string, currency: string, opening: string) {
  await prefix(page, 'n')
  await page.keyboard.type(name)
  await page.keyboard.press('Tab')
  // The closed list mounts just after the focus, and a key before that finds nothing.
  await expect(page.getByRole('listbox', { includeHidden: true })).toBeAttached()
  await page.keyboard.type(currency)
  await expect(page.getByLabel('Currency')).toContainText(currency)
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

async function expectBalances(page: Page, cash: string, total: string) {
  await prefix(page, 'w')
  await expect(page.getByRole('button', { name: /^usd/ })).toContainText('395.00 USD')
  await expect(page.getByRole('button', { name: /^cash/ })).toContainText(cash)
  await expect(page.getByLabel('Total')).toHaveText(total)
}

test('exchanges money with a fee, takes its rate, enters a refund and moves, deletes and brings back the transfer, with no connection and no mouse', async ({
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
  await expect(page.getByLabel(/^TMT/)).toBeFocused()
  await page.evaluate(() => navigator.serviceWorker.ready)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await expect(page.getByLabel(/^TMT/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await addWallet(page, 'usd', 'USD', '500')
  await addWallet(page, 'cash', 'TMT', '100')

  await prefix(page, 's')
  const rate = page.getByLabel('TMT for 1 USD')
  await expect(rate).toBeVisible()
  await expect(async () => {
    await page.keyboard.press('Tab')
    await expect(rate).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.type('19.2')
  await page.keyboard.press('Tab')
  // Long ago, so that the list has a rate on the day the transfer moves to.
  await page.keyboard.type('2020-01-02')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('button', { name: '2 Jan 2020', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Starts on')).toHaveValue('2020-01-01')
  await expect(page.getByLabel('Starts on')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('1 USD = 19.2 TMT')).toBeVisible()

  await prefix(page, 't')
  await enter(page, '$usd > $cash 100 = 1950 fee:5')
  await expect(transfer(page)).toContainText('fee 5.00 USD')
  await expect(day(page, /^Today/).getByRole('listitem')).toHaveCount(1)
  // The heading and the transfer.
  await expect(page.getByRole('grid', { name: 'Just entered' }).getByRole('row')).toHaveCount(2)
  await expect(
    page.getByText('1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?'),
  ).toBeVisible()
  await prefix(page, 'u')
  await prefix(page, 's')
  await expect(page.getByText('1 USD = 19.5 TMT')).toBeVisible()
  await expectBalances(page, '2,050.00 TMT', '9,752.50 TMT')

  await prefix(page, 't')
  await enter(page, '$cash /food 12 !refund')
  await expect(page.getByRole('button', { name: /^Food cash.*\+12.00 TMT/ })).toBeVisible()
  await expectBalances(page, '2,062.00 TMT', '9,764.50 TMT')
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, '1')
  await expect(async () => {
    await page.keyboard.press('k')
    await expect(transfer(page)).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  const date = details.getByRole('row', { name: /^Date/ }).getByRole('gridcell').first()
  for (let field = 0; field < 7; field++) {
    await page.keyboard.press('j')
  }
  await expect(date).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Edit date')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  const newDay = day(page, /^(?!Today).* \d{4}$/).getByRole('listitem')
  // The list shows one month, so the new day is in the month of today.
  await page.keyboard.type(dayFromToday(new Date().getDate() === 1 ? 1 : -1))
  await page.keyboard.press('Enter')
  await expect(newDay).toHaveCount(1)
  await expect(newDay).toContainText('usd → cash')
  await expect(day(page, /^Today/).getByRole('listitem')).toHaveCount(1)

  await prefix(page, 'x')
  await expect(page.getByText('Transfer deleted.')).toBeVisible()
  await expect(transfer(page)).toBeHidden()
  await expect(wallets(page)).toContainText('usd · 500.00 USD')
  await expect(wallets(page)).toContainText('cash · 112.00 TMT')
  await prefix(page, 'u')
  await expect(newDay).toHaveCount(1)
  await expect(transfer(page)).toContainText('fee 5.00 USD')
  await expectBalances(page, '2,062.00 TMT', '9,764.50 TMT')
  await context.close()
})
