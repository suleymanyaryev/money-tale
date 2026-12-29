import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { continueWithTmt, createFirstProfile, expect, openMain, test } from './server'

const since = (page: Page) =>
  page.getByText('Stored on this device since').locator('xpath=following-sibling::span')
/** The date comes a moment after its row. */
async function sinceText(page: Page) {
  await expect(since(page)).not.toBeEmpty()
  return (await since(page).textContent())!
}
const html = (page: Page) => page.locator('html')

/** Chooses a theme and waits until it is stored, not just shown. */
async function chooseTheme(page: Page, name: 'Light' | 'Dark') {
  await page.getByLabel(name).check()
  await expect(html(page)).toHaveAttribute('data-theme', name.toLowerCase())
  await expect(page.getByRole('group', { name: 'Theme' })).toHaveAttribute('aria-busy', 'false')
}

/** Opens the app on a new database and answers the first start question. */
async function start(page: Page, url: string) {
  await page.goto(`${url}/settings`)
  await continueWithTmt(page)
}

async function openSettings(page: Page, url: string) {
  await page.goto(`${url}/settings`)
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.getByText('Works offline').locator('xpath=following-sibling::span')).toHaveText(
    'Yes',
    { timeout: 20_000 },
  )
}

test('opens and saves with no connection', async ({ page, app }) => {
  await start(page, app.url)
  await openSettings(page, app.url)
  await chooseTheme(page, 'Dark')
  const firstDate = await sinceText(page)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()

  await page.goto(app.url)
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('s')
  await expect(page.getByLabel('Dark')).toBeChecked()
  await expect(since(page)).toHaveText(firstDate)

  await chooseTheme(page, 'Light')
  await page.reload()
  await expect(page.getByLabel('Light')).toBeChecked()
})

test('keeps data after the browser restarts', async ({ browserName, playwright, app }, info) => {
  const launch = () =>
    playwright[browserName].launchPersistentContext(info.outputPath('restart-profile'), {
      channel: info.project.use.channel,
    })
  let context = await launch()
  let page = context.pages()[0]!
  await start(page, app.url)
  await openSettings(page, app.url)
  await chooseTheme(page, 'Dark')
  const firstDate = await sinceText(page)
  await context.close()

  await app.stop()
  context = await launch()
  page = context.pages()[0]!
  await page.goto(`${app.url}/settings`)
  await openMain(page)
  await expect(page.getByLabel('Dark')).toBeChecked()
  await expect(since(page)).toHaveText(firstDate)
  await context.close()
})

test('asks before updating and never interrupts typing', async ({ page, context, app }) => {
  await start(page, app.url)
  await openSettings(page, app.url)
  await chooseTheme(page, 'Dark')
  const other = await context.newPage()
  await other.goto(`${app.url}/settings`)
  await openMain(other)
  await openSettings(other, app.url)
  await page.reload()
  await other.reload()
  await expect(other.getByLabel('Dark')).toBeChecked()

  await other.keyboard.press('ControlOrMeta+k')
  await other.getByRole('combobox').fill('half typed')

  app.release()
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    await registration?.update()
  })
  await expect(page.getByText('A new version is ready.')).toBeVisible()
  await expect(other.getByRole('combobox')).toHaveValue('half typed')

  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Update and reload' }).click()
  await reloaded
  await expect(page.getByLabel('Dark')).toBeChecked()
  await expect(page.getByText('A new version is ready.')).toBeHidden()

  await expect(other.getByText('Money Tale was updated in another tab.')).toBeAttached()
  await expect(other.getByRole('combobox')).toHaveValue('half typed')
})

test('shares changes between open tabs', async ({ page, context, app }) => {
  await start(page, app.url)
  await openSettings(page, app.url)
  const other = await context.newPage()
  await other.goto(`${app.url}/settings`)
  await openMain(other)
  await openSettings(other, app.url)
  await chooseTheme(page, 'Dark')
  await expect(html(other)).toHaveAttribute('data-theme', 'dark')
  await chooseTheme(other, 'Light')
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await expect(since(other)).toHaveText(await sinceText(page))
})

test('works by keyboard alone', async ({ page, app }) => {
  await page.goto(app.url)
  await createFirstProfile(page)
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByText('No wallets yet')).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('t')
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('sett')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('t')
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('dark')
  await page.keyboard.press('Enter')
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
})

test('keeps the sidebar folded after a reload', async ({ page, app }) => {
  await start(page, app.url)
  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect(sidebar.getByText('Money Tale')).toBeVisible()
  await prefix(page, 'b')
  await expect(sidebar.getByText('Money Tale')).toBeHidden()

  await page.reload()
  await expect(sidebar.getByRole('button', { name: 'Unfold sidebar' })).toBeVisible()
  await expect(sidebar.getByText('Money Tale')).toBeHidden()
  await sidebar.getByRole('link', { name: 'Debts' }).click()
  await expect(page.getByRole('heading', { name: 'Debts' })).toBeVisible()
})

test('fits a narrow phone', async ({ page, app }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await start(page, app.url)
  await openSettings(page, app.url)
  expect(await overflow()).toBe(0)
  await page.getByRole('link', { name: 'Transactions' }).click()
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  expect(await overflow()).toBe(0)
  await page.getByRole('link', { name: 'Debts' }).click()
  await expect(page.getByRole('heading', { name: 'Debts' })).toBeVisible()
  expect(await overflow()).toBe(0)
})

test('explains the problem in a private Safari window', async ({ browser, browserName, app }) => {
  test.skip(browserName !== 'webkit', 'Other browsers allow this storage in private windows')
  const page = await browser.newPage()
  await page.goto(app.url)
  await expect(page.getByRole('alert')).toContainText('Your data could not be opened')
  await expect(page.getByRole('alert')).toContainText('Private windows can block storage')
  await page.close()
})
