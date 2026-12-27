import type { Page } from '@playwright/test'
import { continueWithTmt, createFirstProfile, expect, openMain, test } from './server'

const question = (page: Page) => page.getByRole('heading', { name: 'Choose your main currency' })

test('asks for the main currency once, by keyboard, on any address', async ({ page, app }) => {
  await page.goto(`${app.url}/settings`)
  await createFirstProfile(page)
  await expect(question(page)).toBeVisible()
  await expect(page.getByText('locked after your first transaction')).toBeVisible()
  await expect(page.getByLabel(/^TMT/)).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('button', { name: 'Continue with USD' })).toBeVisible()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('s')
  await expect(page.getByLabel(/^USD/)).toBeChecked()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(question(page)).toBeHidden()
  await page.goto(app.url)
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  await expect(question(page)).toBeHidden()
})

test('opens the app in another tab when the question is answered', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await createFirstProfile(page)
  await expect(question(page)).toBeVisible()
  const other = await context.newPage()
  await other.goto(app.url)
  await openMain(other)
  await expect(question(page)).toBeVisible()
  await expect(question(other)).toBeVisible()

  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByText('No wallets yet')).toBeVisible()
  await expect(other.getByText('No transactions this month.')).toBeVisible()
})

test('leaves the profile from the question, which is asked again', async ({ page, app }) => {
  await page.goto(app.url)
  await createFirstProfile(page)
  await page.getByRole('button', { name: 'Exit profile' }).click()
  await openMain(page)
  await expect(question(page)).toBeVisible()
})

test('changes the main currency in Settings', async ({ page, app }) => {
  await page.goto(`${app.url}/settings`)
  await continueWithTmt(page)
  await page.keyboard.press('Control+b')
  await page.keyboard.press('s')
  await expect(page.getByLabel(/^TMT/)).toBeChecked()

  await page.getByLabel(/^EUR/).click()
  await expect(page.getByRole('group', { name: 'Main currency' })).toHaveAttribute(
    'aria-busy',
    'false',
  )
  await expect(page.getByLabel(/^EUR/)).toBeChecked()
  await page.reload()
  await expect(page.getByLabel(/^EUR/)).toBeChecked()
})

test('fits a phone', async ({ page, app }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await page.goto(app.url)
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await expect(page.getByRole('heading', { name: 'New profile' })).toBeVisible()
  expect(await overflow()).toBe(0)
  await createFirstProfile(page)
  await expect(question(page)).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.getByRole('button', { name: /^Continue with/ }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: /^Continue with/ })).toBeInViewport()
})
