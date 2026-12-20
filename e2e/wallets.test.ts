import type { Page } from '@playwright/test'
import { expect, test } from './server'

/** Opens the app on a new database, answers the first start question and lands on Wallets. */
async function start(page: Page, url: string) {
  await page.goto(url)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
}

test('adds, shows and corrects wallets by keyboard, and shows them in another tab', async ({
  page,
  context,
  app,
}) => {
  await start(page, app.url)
  await expect(page.getByText('No wallets yet')).toBeVisible()
  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await expect(other.getByText('No wallets yet')).toBeVisible()

  await page.keyboard.press('n')
  await expect(page.getByLabel('Name')).toBeFocused()
  await expect(page.getByLabel('Currency')).toHaveValue('TMT')
  await page.keyboard.type('Cash')
  await page.getByLabel('Opening balance').fill('1840,5')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await expect(page.getByLabel('Total')).toHaveText('1,840.50 TMT')

  await page.keyboard.press('n')
  await page.keyboard.type('Dollars')
  await page.getByLabel('Currency').selectOption('USD')
  await page.getByLabel('Opening balance').fill('-20')
  await page.keyboard.press('Enter')

  await expect(other.getByRole('button', { name: /Dollars/ })).toContainText('−20.00 USD')
  await expect(other.getByRole('button', { name: /Dollars/ })).toContainText('no rate')
  await expect(other.getByText('USD not included, no rate.')).toBeVisible()
  await expect(other.getByLabel('Total')).toHaveText('1,840.50 TMT')
  const names = other.getByRole('button', { name: /TMT$|USD$|no rate$/ })
  await expect(names.first()).toContainText('Cash')

  await page.getByRole('button', { name: /Cash/ }).click()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('heading', { name: 'Dollars' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Dollars/ })).toBeFocused()

  await page.getByLabel('Name').fill('cash')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Another wallet already has this name.')).toBeVisible()
  await page.getByLabel('Name').fill('Dollar box')
  await page.getByLabel('Opening balance').fill('1,840')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Use at most 2 decimals.')).toBeVisible()
  await expect(page.getByLabel('Opening balance')).toHaveValue('1,840')
  await page.getByLabel('Opening balance').fill('')
  await page.keyboard.press('Enter')
  await expect(other.getByRole('button', { name: /Dollar box/ })).toContainText('0.00 USD')

  await page.reload()
  await expect(page.getByRole('button', { name: /Cash/ })).toContainText('1,840.50 TMT')
})

const order = (view: Page) => view.getByRole('list').getByRole('button').allTextContents()
const names = (texts: string[]) => texts.map((text) => text.replace(/0\.00 TMT$/, ''))

test('moves a wallet by button, shortcut and palette, and keeps the order', async ({
  page,
  context,
  app,
}) => {
  await start(page, app.url)
  for (const name of ['Cash', 'Card', 'Savings']) {
    await page.keyboard.press('n')
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)

  await page.getByRole('button', { name: /Savings/ }).click()
  await expect(page.getByRole('button', { name: 'Move down' })).toBeDisabled()
  await page.keyboard.press('Alt+ArrowUp')
  await expect(page.getByRole('button', { name: /Savings/ })).toBeFocused()
  await expect.poll(async () => names(await order(page))).toEqual(['Cash', 'Savings', 'Card'])
  await expect.poll(async () => names(await order(other))).toEqual(['Cash', 'Savings', 'Card'])

  await page.getByRole('button', { name: 'Move up' }).click()
  await expect(page.getByRole('button', { name: 'Move up' })).toBeDisabled()
  await expect.poll(async () => names(await order(page))).toEqual(['Savings', 'Cash', 'Card'])

  await page.getByRole('button', { name: /Savings/ }).focus()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('move wallet down')
  await page.keyboard.press('Enter')
  await expect.poll(async () => names(await order(page))).toEqual(['Cash', 'Savings', 'Card'])
  await expect(page.getByRole('button', { name: /Savings/ })).toBeFocused()

  await page.getByLabel('Name').focus()
  await page.keyboard.press('Alt+ArrowUp')
  await expect.poll(async () => names(await order(page))).toEqual(['Cash', 'Savings', 'Card'])

  await page.reload()
  await expect.poll(async () => names(await order(page))).toEqual(['Cash', 'Savings', 'Card'])

  await page.keyboard.press('n')
  await page.keyboard.type('Jar')
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => names(await order(page)))
    .toEqual(['Cash', 'Savings', 'Card', 'Jar'])
})

test('opens Wallets with w, and lists its keys in the palette and Settings', async ({
  page,
  app,
}) => {
  await start(page, app.url)
  await page.keyboard.press('t')
  await expect(page.getByText('No transactions yet')).toBeVisible()
  await page.keyboard.press('w')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()

  await page.keyboard.press('s')
  await expect(page.getByText('New wallet')).toBeVisible()
  await page.keyboard.press('n')
  await expect(page.getByLabel('Name')).toBeFocused()

  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('new wal')
  await expect(page.getByRole('option', { name: /New wallet/ })).toBeVisible()
})

test('shows one pane at a time on a phone, without scrolling sideways', async ({ page, app }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await start(page, app.url)
  await page.getByRole('button', { name: /New/ }).click()
  await expect(page.getByLabel('Name')).toBeVisible()
  await expect(page.getByRole('button', { name: /New/ })).toBeHidden()
  await page.getByLabel('Name').fill('A wallet with quite a long name to see how it wraps')
  await page.getByLabel('Opening balance').fill('1234567.89')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /A wallet/ })).toBeVisible()

  await page.getByRole('button', { name: 'Wallets' }).click()
  await expect(page.getByLabel('Name')).toBeHidden()
  await expect(page.getByRole('button', { name: /A wallet/ })).toContainText('1,234,567.89 TMT')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})
