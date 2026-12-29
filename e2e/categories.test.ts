import type { Page } from '@playwright/test'
import { continueWithTmt, expect, openMain, test } from './server'

const rows = (page: Page) => page.getByRole('list').getByRole('button')
const row = (page: Page, name: string) =>
  rows(page).and(page.getByRole('button', { name, exact: true }))

/** Runs a palette command by typing part of its title. */
async function command(page: Page, title: string) {
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type(title)
  await page.keyboard.press('Enter')
}

test('changes the category tree by keyboard with no connection and keeps it after a restart', async ({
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

  await continueWithTmt(page)
  await page.keyboard.press('Control+b')
  await page.keyboard.press('c')
  await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()
  await expect(row(page, 'Food & drink')).toBeVisible()
  await expect(row(page, 'Fruits & veggies')).toBeVisible()
  await expect(row(page, 'Transport')).toBeVisible()

  // Add two children of Food & drink. "n" starts in the group of the chosen row.
  await row(page, 'Food & drink').focus()
  await page.keyboard.press('Enter')
  for (const name of ['Coffee', 'Tea']) {
    await page.keyboard.press('Control+b')
    await page.keyboard.press('n')
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }

  // Rename Coffee and move it under Home.
  await row(page, 'Coffee').focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Name').fill('Coffee beans')
  await page.getByLabel('Parent').click()
  await page.getByRole('option', { name: 'Home' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Coffee beans' })).toBeVisible()
  await expect(row(page, 'Coffee beans')).toBeVisible()
  await expect(row(page, 'Coffee')).toBeHidden()

  // Merge Tea into Bread: the select takes the focus once the palette has closed.
  await row(page, 'Tea').focus()
  await page.keyboard.press('Enter')
  await command(page, 'merge category')
  await expect(page.getByLabel('Merge into')).toBeFocused()
  // Tab takes the one match and goes on to the button that this draws.
  await page.keyboard.type('bread')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Merge into Food & drink / Bread' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toContainText('“Tea” merged into “Bread”.')
  await expect(row(page, 'Tea')).toBeHidden()

  // Archive a group, with its children, then bring it back and archive it again.
  await row(page, 'Transport').focus()
  await page.keyboard.press('Enter')
  await command(page, 'archive category')
  await expect(page.getByRole('status')).toContainText('Category archived.')
  await expect(page.getByText('Archived (5)')).toBeVisible()
  await command(page, 'bring category back')
  await expect(page.getByRole('status')).toContainText('Category brought back.')
  await expect(page.getByText('Archived (', { exact: false })).toBeHidden()
  await command(page, 'archive category')
  await expect(page.getByText('Archived (5)')).toBeVisible()

  // Delete and undo, then delete for good.
  await row(page, 'Documentation').focus()
  await page.keyboard.press('Enter')
  // Not offered until the app knows that nothing uses the category.
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await command(page, 'delete category')
  await expect(page.getByRole('status')).toContainText('Category deleted.')
  await expect(row(page, 'Documentation')).toBeHidden()
  await command(page, 'undo')
  await expect(row(page, 'Documentation')).toBeVisible()
  await row(page, 'Marriage').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await command(page, 'delete category')
  await expect(row(page, 'Marriage')).toBeHidden()

  // The page's key is listed in the shortcuts dialog, and the commands in the palette.
  await page.keyboard.press('Control+b')
  await page.keyboard.press('?')
  const shortcuts = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(shortcuts.getByText('New category')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(shortcuts).toBeHidden()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('category')
  await expect(page.getByRole('option', { name: /New category/ })).toBeVisible()
  await page.keyboard.press('Escape')

  const before = await rows(page).allTextContents()
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(`${app.url}/categories`)
  await openMain(page)
  await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeHidden()
  await expect.poll(() => rows(page).allTextContents()).toEqual(before)
  await expect(row(page, 'Coffee beans')).toBeVisible()
  await expect(row(page, 'Documentation')).toBeVisible()
  await expect(row(page, 'Marriage')).toBeHidden()
  await expect(row(page, 'Tea')).toBeHidden()
  await expect(page.getByText('Archived (5)')).toBeVisible()
  await context.close()
})

test('fits a phone, in light and dark', async ({ page, app }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto(`${app.url}/settings`)
  await continueWithTmt(page)
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  for (const theme of ['Dark', 'Light']) {
    await page.keyboard.press('Control+b')
    await page.keyboard.press('s')
    await page.getByLabel(theme).check()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme.toLowerCase())
    await expect(page.getByRole('group', { name: 'Theme' })).toHaveAttribute('aria-busy', 'false')

    await page.keyboard.press('Control+b')
    await page.keyboard.press('c')
    await expect(row(page, 'Food & drink')).toBeVisible()
    expect(await overflow()).toBe(0)
    await row(page, 'Food & drink').click()
    await expect(page.getByLabel('Name')).toHaveValue('Food & drink')
    await expect(row(page, 'Food & drink')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Archive' })).toBeVisible()
    expect(await overflow()).toBe(0)
    await page.getByRole('button', { name: 'Categories' }).click()
  }
})
