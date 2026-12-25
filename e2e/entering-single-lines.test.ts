import type { Page } from '@playwright/test'
import { continueWithTmt, expect, test } from './server'

/** The calendar day as the app writes it, the given number of days before today. */
function day(daysAgo: number) {
  const date = new Date(Date.now() - daysAgo * 86_400_000)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const shortDay = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 86_400_000).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })

const quickLine = (page: Page) => page.getByLabel('Quick line')

/** Types a line and presses Enter, then waits until the line is saved and the input is empty. */
async function enter(page: Page, line: string) {
  await quickLine(page).pressSequentially(line)
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

/** Types a name that is no item yet and takes "Create …" with Tab. */
async function createItem(page: Page, name: string) {
  await quickLine(page).pressSequentially(name)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('region', { name: 'Reads as' }).getByTitle('new')).toHaveCount(0)
}

async function addWallet(page: Page, name: string, opening: string) {
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type(name)
  await page.getByLabel('Opening balance').fill(opening)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

test('enters, fixes and deletes lines with no connection and keeps everything after a restart', async ({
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
  const wallets = () => page.getByLabel('Wallet shown')
  await page.goto(app.url)
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await continueWithTmt(page)
  await addWallet(page, 'Cash', '100')
  await addWallet(page, 'Card', '500')
  await page.keyboard.press('Control+b')
  await page.keyboard.press('t')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await expect(quickLine(page)).toBeFocused()

  const suggestions = page.getByRole('listbox', { name: 'Suggestions' })
  await quickLine(page).pressSequentially('8 ')
  const place = await quickLine(page).boundingBox()
  await quickLine(page).pressSequentially('/fo')
  await expect(suggestions).toBeVisible()
  // The reason under the hint text moves the quick line up, which is not the popover's doing.
  const open = await quickLine(page).boundingBox()
  expect(open).toMatchObject({ width: place!.width, height: place!.height })
  await page.keyboard.press('Escape')
  await expect(suggestions).toBeHidden()
  expect(await quickLine(page).boundingBox()).toEqual(open)
  await page.keyboard.press('Escape')
  await expect(quickLine(page)).toHaveValue('')

  await createItem(page, 'potato')
  await enter(page, '11.64')
  await enter(page, '/taxi 20+15+20')
  await enter(page, '/salary 1000')
  await createItem(page, 'bread')
  await enter(page, `6 ? date:${day(1).slice(5)}`)
  await enter(page, '/food 8 ; lunch')
  await enter(page, '$card /taxi 12')
  await enter(page, '/tickets 9')
  await enter(page, '/taxi 7.50')
  await enter(page, '/food 4')
  await enter(page, 'bread /food 3')

  await expect(page.getByRole('grid', { name: 'Just entered' }).getByRole('row')).toHaveCount(11)
  await expect(wallets()).toContainText('Cash · 995.86 TMT')
  await expect(wallets()).toContainText('Card · 488.00 TMT')
  // A line with no category is money out and waits to be finished. Income raises the balance.
  await expect(
    page.getByRole('button', { name: /^potato Cash −11.64 TMT to finish/ }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /^Salary Cash \+1,000.00 TMT/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^bread Cash −6.00 TMT to finish/ })).toBeVisible()

  // Fix the amount of the last grid row. The grid is pane 2, and stops at its last row.
  await page.keyboard.press('Control+b')
  await page.keyboard.press('2')
  for (let row = 0; row < 11; row++) {
    await page.keyboard.press('j')
  }
  for (let cell = 0; cell < 3; cell++) {
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Backspace')
  await page.keyboard.type('3.25')
  await page.keyboard.press('Enter')

  // Fix the amount of Taxi in the details pane, then delete it and undo.
  const taxi = page.getByRole('button', { name: /^Taxi Cash −55.00 TMT/ })
  await page.keyboard.press('Control+b')
  await page.keyboard.press('1')
  await expect(page.getByRole('button', { name: /^potato/ })).toBeFocused()
  await page.keyboard.press('j')
  await expect(taxi).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  await page.keyboard.press('j')
  await page.keyboard.press('j')
  await expect(details.getByRole('gridcell', { name: '−55.00 TMT' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Edit amount')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('50')
  await page.keyboard.press('Enter')
  await expect(wallets()).toContainText('Cash · 1,000.61 TMT')
  await page.keyboard.press('h')
  await expect(page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ })).toBeFocused()
  await page.keyboard.press('d')
  await expect(page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ })).toBeFocused()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('x')
  await expect(page.getByText('Transaction deleted.')).toBeVisible()
  await expect(wallets()).toContainText('Cash · 1,050.61 TMT')
  await page.keyboard.press('Control+b')
  await page.keyboard.press('u')
  await expect(wallets()).toContainText('Cash · 1,000.61 TMT')
  await expect(page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ })).toBeVisible()

  // Delete from the details pane, and undo.
  await page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ }).click()
  await page.keyboard.press('Enter')
  await expect(details.getByRole('gridcell', { selected: true })).toBeFocused()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('x')
  await expect(page.getByText('Transaction deleted.')).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('u')
  await expect(wallets()).toContainText('Cash · 1,000.61 TMT')
  await expect(page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ })).toBeVisible()

  // Leave text, an earlier date and another wallet behind, then restart the browser.
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type('tea 5')
  const earlier = shortDay(2)
  for (const daysAgo of [1, 2]) {
    await page.keyboard.press('Alt+[')
    await expect(page.getByRole('button', { name: 'Date for all' })).toHaveText(shortDay(daysAgo))
  }
  await wallets().selectOption({ label: 'Card · 488.00 TMT' })
  await expect(page.getByText('Balance of this wallet')).toBeVisible()
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeHidden()
  await expect(quickLine(page)).toHaveValue('tea 5')
  await expect(page.getByRole('button', { name: 'Date for all' })).toHaveText(earlier)
  await expect(wallets().locator('option:checked')).toHaveText('Card · 488.00 TMT')
  await expect(page.getByLabel('Balance shown')).toContainText('488.00 TMT')
  await expect(wallets()).toContainText('Cash · 1,000.61 TMT')
  await expect(wallets()).toContainText('Card · 488.00 TMT')

  // With all wallets shown again, a new line still goes to the card, also after a reload.
  await wallets().selectOption({ label: 'All wallets' })
  await expect(page.getByText('All wallets, at today’s rates')).toBeVisible()
  await page.reload()
  await expect(wallets().locator('option:checked')).toHaveText('All wallets')
  await quickLine(page).fill('')
  await enter(page, '/taxi 8')
  await expect(wallets()).toContainText('Card · 480.00 TMT')
  await expect(wallets()).toContainText('Cash · 1,000.61 TMT')
  await page.getByRole('button', { name: 'This month' }).click()
  await expect(
    page.getByRole('button', { name: /^potato Cash −11.64 TMT to finish/ }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /^Taxi Cash −50.00 TMT/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Salary Cash \+1,000.00 TMT/ })).toBeVisible()
  await context.close()
})
