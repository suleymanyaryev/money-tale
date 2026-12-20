import type { Page } from '@playwright/test'
import { expect, test } from './server'

async function startWithDollarWallet(page: Page, url: string) {
  await page.goto(url)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await page.keyboard.press('n')
  await page.keyboard.type('Dollars')
  await page.getByLabel('Currency').selectOption('USD')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Dollars' })).toBeVisible()
  await page.keyboard.press('s')
}

test('keeps my own rates in Settings, locks the main currency, and keeps them after a reload', async ({
  page,
  app,
}) => {
  await startWithDollarWallet(page, app.url)
  const usd = page.getByRole('form', { name: 'USD rate' })

  await expect(page.getByText('USD has no rate today')).toBeVisible()
  await expect(usd.getByLabel('Starts on')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/)
  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeEnabled()

  await usd.getByLabel('TMT for 1 USD').fill('0')
  await page.keyboard.press('Enter')
  await expect(page.getByText('A rate must be above zero.')).toBeVisible()
  await usd.getByLabel('TMT for 1 USD').fill('19,5')
  await page.keyboard.press('Enter')
  await expect(page.getByText('1 USD = 19.5 TMT')).toBeVisible()
  await expect(page.getByText(/^Since \d+ \w+ \d{4}\./)).toBeVisible()
  await expect(usd).toBeHidden()

  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeDisabled()
  await expect(page.getByText(/Locked while rates are saved/)).toBeVisible()

  await page.getByRole('button', { name: 'Change rate' }).click()
  await usd.getByLabel('TMT for 1 USD').fill('19.8')
  await usd.getByLabel('Starts on').fill('2099-01-01')
  await usd.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('1 USD = 19.5 TMT')).toBeVisible()
  await expect(page.getByText('Changes to 19.8 on 1 Jan 2099.')).toBeVisible()

  await page.getByRole('button', { name: 'Change rate' }).click()
  await usd.getByLabel('TMT for 1 USD').fill('19.9')
  await usd.getByLabel('Starts on').fill('2099-01-01')
  await usd.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Changes to 19.9 on 1 Jan 2099.')).toBeVisible()
  await page.getByText('All rates (2)').click()
  await expect(page.getByText('from 1 Jan 2099')).toHaveCount(1)

  await page.getByRole('button', { name: 'EUR' }).click()
  await expect(page.getByText('EUR has no rate today')).toBeVisible()
  await expect(page.getByRole('button', { name: 'EUR' })).toBeHidden()

  await page.reload()
  await expect(page.getByText('Changes to 19.9 on 1 Jan 2099.')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeDisabled()
})

test('shows a currency that only has a later rate with its fields open, at phone width', async ({
  page,
  app,
}) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await startWithDollarWallet(page, app.url)
  const usd = page.getByRole('form', { name: 'USD rate' })
  await usd.getByLabel('TMT for 1 USD').fill('20')
  await usd.getByLabel('Starts on').fill('2099-06-01')
  await usd.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByText('USD has no rate today')).toBeVisible()
  await expect(page.getByText('Changes to 20 on 1 Jun 2099.')).toBeVisible()
  await expect(usd).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})

test('deletes a rate with Undo, unlocks the main currency with the last one, and refuses a stale Undo', async ({
  page,
  app,
}) => {
  await startWithDollarWallet(page, app.url)
  const usd = page.getByRole('form', { name: 'USD rate' })
  const message = page.getByRole('status')
  await usd.getByLabel('TMT for 1 USD').fill('19.5')
  await usd.getByLabel('Starts on').fill('2026-11-01')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeDisabled()

  await page.getByText('All rates (1)').click()
  await page.getByRole('button', { name: 'Delete the rate from 1 Nov 2026' }).click()
  await expect(message).toContainText('Rate deleted.')
  await expect(page.getByText('USD has no rate today')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeEnabled()

  await message.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('1 USD = 19.5 TMT')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^EUR/ })).toBeDisabled()

  await page.getByText('All rates (1)').click()
  await page.getByRole('button', { name: 'Delete the rate from 1 Nov 2026' }).click()
  await expect(message).toContainText('Rate deleted.')
  await usd.getByLabel('TMT for 1 USD').fill('20')
  await usd.getByLabel('Starts on').fill('2026-11-01')
  await page.keyboard.press('Enter')
  await message.getByRole('button', { name: 'Undo' }).click()
  await expect(message).toContainText('Not undone. There is a rate for the same currency and date')
  await expect(page.getByText('1 USD = 20 TMT')).toBeVisible()
})

test('totals the wallets at the rate valid today, also in another tab', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await page.keyboard.press('n')
  await page.keyboard.type('Cash')
  await page.getByLabel('Opening balance').fill('10')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await page.keyboard.press('n')
  await page.keyboard.type('Dollars')
  await page.getByLabel('Currency').selectOption('USD')
  await page.getByLabel('Opening balance').fill('312.40')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Dollars' })).toBeVisible()
  await expect(page.getByLabel('Total')).toHaveText('10.00 TMT')

  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await expect(other.getByText('USD not included, no rate.')).toBeVisible()
  await other.getByRole('link', { name: 'Add a rate' }).click()
  const usd = other.getByRole('form', { name: 'USD rate' })
  await usd.getByLabel('Starts on').fill('2099-01-01')
  await usd.getByLabel('TMT for 1 USD').fill('30')
  await usd.getByRole('button', { name: 'Save' }).click()
  await expect(other.getByText('Changes to 30 on 1 Jan 2099.')).toBeVisible()

  await expect(page.getByLabel('Total')).toHaveText('10.00 TMT')
  await expect(page.getByText('USD not included, no rate.')).toBeVisible()

  await usd.getByLabel('TMT for 1 USD').fill('19,5')
  await usd.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByLabel('Total')).toHaveText('6,101.80 TMT')
  await expect(page.getByRole('button', { name: /Dollars/ })).toContainText('6,091.80 TMT at 19.5')
  await expect(page.getByText(/not included/)).toBeHidden()
})
