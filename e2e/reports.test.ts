import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const verdict = (page: Page) => page.getByRole('region', { name: 'Verdict' })
const row = (page: Page, name: RegExp) =>
  page.getByRole('region', { name: 'Categories' }).getByRole('button', { name })
const category = (page: Page) => page.getByRole('region', { name: 'Category', exact: true })
const chips = (page: Page) => page.getByRole('list', { name: 'Filters' }).getByRole('listitem')

async function enter(page: Page, line: string) {
  await page.keyboard.type(line)
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

/** In the usual up to today on every day of a month, since it is a first. */
function firstOfLastMonth() {
  const today = new Date()
  const first = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-01`
}

test('reviews a month, a category and an item, with no connection and no mouse', async ({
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
  await page.keyboard.type('cash')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'cash' })).toBeVisible()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await enter(page, `Meat /food 100 date:${firstOfLastMonth()}`)
  await enter(page, 'Meat /food 150')
  await enter(page, 'Bread /food 30')
  await enter(page, '/taxi 20')
  await enter(page, '/salary 500')

  await prefix(page, 'f')
  await expect(verdict(page)).toHaveText(
    'On the way to about 200 this month, 100 more than usual. So far you spent 200 and earned 500, which leaves +300. Food & drink and Transport took more than usual.',
  )
  await expect(page.getByRole('application', { name: /^The expense of/ })).toBeVisible()
  const food = row(page, /^Food & drink/)
  await expect(food).toHaveText(/180.*100.*\+80/)

  // The rows are one stop of Tab, the last of the page.
  await expect(async () => {
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    await expect(food).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.press('Enter')
  await expect(category(page).getByRole('heading', { name: 'Food & drink' })).toBeFocused()
  await expect(category(page).getByRole('application', { name: /12 months/ })).toBeVisible()
  await expect(
    category(page).getByRole('list', { name: 'Transactions' }).getByRole('listitem'),
  ).toHaveCount(2)

  await page.keyboard.press('ArrowDown')
  await expect(category(page).getByRole('button', { name: /^Meat 150/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(chips(page)).toHaveText(['item:Meat'])
  await expect(verdict(page)).toContainText(
    'On the way to about 150 this month, 50 more than usual.',
  )
  await expect(page.getByRole('region', { name: 'What I have' })).toBeHidden()

  await page.goBack()
  const isTheReportBefore = async () => {
    await expect(verdict(page)).toContainText('On the way to about 200 this month')
    await expect(chips(page)).toHaveCount(0)
    await expect(category(page).getByRole('heading', { name: 'Food & drink' })).toBeVisible()
    await expect(category(page).getByRole('button', { name: /^Bread 30/ })).toBeVisible()
  }
  await isTheReportBefore()

  await page.reload()
  await isTheReportBefore()
  await context.close()
})
