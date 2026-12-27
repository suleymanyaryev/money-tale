import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const list = (page: Page) => page.getByRole('region', { name: 'Transactions', exact: true })
const rows = (page: Page, name: RegExp) => list(page).getByRole('button', { name })
const chips = (page: Page) =>
  list(page).getByRole('list', { name: 'Filters' }).getByRole('listitem')
const selection = (page: Page) => page.getByRole('region', { name: 'Selection' })

async function enter(page: Page, line: string) {
  await page.keyboard.type(line)
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

test('finds, changes, finishes and deletes transactions, with no connection and no mouse', async ({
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
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Opening balance')).toBeFocused()
  await page.keyboard.type('1000')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'cash' })).toBeVisible()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await enter(page, '/taxi 60 ; ride to the airport')
  await enter(page, '/taxi 55 ; night ride')
  await enter(page, '/taxi 40 ; ride home')
  await enter(page, '/food 80 ; dinner')
  await enter(page, '/tickets 9 ? ; which train')
  await enter(page, '/tickets 7 ? ; which bus')

  // Find by the line, from another page.
  await prefix(page, 'w')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await prefix(page, '/')
  await expect(page.getByLabel('Search', { exact: true })).toBeFocused()
  await page.keyboard.type('RIDE')
  await expect(list(page).getByText('3 matches')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(chips(page)).toHaveText(['“RIDE”'])
  await expect(rows(page, /^Taxi/).first()).toBeFocused()

  // Add a filter in the form.
  await prefix(page, '\\')
  const form = page.getByRole('region', { name: 'Advanced search' })
  await expect(form.getByLabel('Text')).toBeFocused()
  const smallest = form.getByLabel('Amount from')
  for (let field = 0; field < 3; field++) {
    await page.keyboard.press('Tab')
  }
  await expect(smallest).toBeFocused()
  await page.keyboard.type('50')
  await expect(list(page).getByText('2 matches')).toBeVisible()
  const total = list(page).getByRole('region', { name: 'Total of the matches' })
  await expect(total).toHaveText('In0.00Out−115.00Net, TMT−115.00')
  await page.keyboard.press('Enter')
  await expect(form).toBeHidden()

  // The search is still there after a reload.
  await page.reload()
  await expect(list(page).getByText('2 matches')).toBeVisible()
  await expect(chips(page)).toHaveCount(2)
  await expect(total).toHaveText('In0.00Out−115.00Net, TMT−115.00')

  // Select all, change the category, undo.
  await prefix(page, 'a')
  await expect(selection(page)).toContainText('2 selected')
  await expect(selection(page)).toContainText('−115.00 TMT')
  await prefix(page, 'e')
  await expect(selection(page).getByLabel('Category', { exact: true })).toBeFocused()
  await page.keyboard.type('tickets')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Category changed on 2 transactions.')).toBeVisible()
  await expect(rows(page, /^Tickets/)).toHaveCount(2)
  await prefix(page, 'u')
  await expect(rows(page, /^Taxi/)).toHaveCount(2)
  await expect(rows(page, /^Tickets/)).toHaveCount(0)

  // Work off one line "to finish".
  await prefix(page, 'q')
  await expect(list(page).getByText('2 matches')).toBeVisible()
  await expect(chips(page)).toHaveText(['to finish'])
  await expect(rows(page, /which train/)).toBeFocused()
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  const mark = details
    .getByRole('row', { name: /^To finish/i })
    .getByRole('gridcell')
    .first()
  await expect(async () => {
    await page.keyboard.press('j')
    await expect(mark).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.press('Enter')
  await expect(list(page).getByText('1 match', { exact: true })).toBeVisible()
  await page.keyboard.press('h')
  await expect(rows(page, /which bus/)).toBeFocused()

  // Back to the month, then delete several and undo.
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Balance shown')).toHaveText('749.00 TMT')
  await expect(rows(page, /TMT/)).toHaveCount(6)
  await prefix(page, '1')
  // The list goes on from the finished line, the last but one.
  await expect(rows(page, /which train/)).toBeFocused()
  await page.keyboard.press('x')
  await page.keyboard.press('Shift+ArrowUp')
  await page.keyboard.press('Shift+ArrowUp')
  await expect(selection(page)).toContainText('3 selected')
  await prefix(page, 'x')
  await expect(page.getByText('3 transactions deleted.')).toBeVisible()
  await expect(rows(page, /TMT/)).toHaveCount(3)
  await prefix(page, 'u')
  await expect(rows(page, /TMT/)).toHaveCount(6)
  await expect(page.getByLabel('Balance shown')).toHaveText('749.00 TMT')
  await context.close()
})
