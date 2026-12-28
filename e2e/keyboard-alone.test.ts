import { prefix } from './keys'
import { createFirstProfile, expect, test } from './server'

test('walks the main flow by keyboard alone', async ({ page, context, app }) => {
  const quickLine = page.getByLabel('Quick line')
  const balance = page.getByLabel('Balance shown')
  const food = page.getByRole('button', { name: /^Food & drink Cash −8.00 TMT/ })
  const lastAmount = page
    .getByRole('grid', { name: 'Just entered' })
    .getByRole('gridcell', { name: '−13.00 TMT', exact: true })
  const tabs = context.pages().length
  await page.goto(app.url)
  await createFirstProfile(page)
  await expect(page.getByLabel(/^TMT/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Opening balance')).toBeFocused()
  await page.keyboard.type('100')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()

  await prefix(page, 't')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await expect(quickLine).toBeFocused()
  await page.keyboard.type('/food 8')
  await page.keyboard.press('Enter')
  await expect(quickLine).toHaveValue('')

  // Ctrl+B in the quick line types nothing, moves no caret and opens nothing of the browser's.
  await page.keyboard.type('/taxi')
  await page.keyboard.press('Control+b')
  await page.keyboard.press('Escape')
  await page.keyboard.type(' 12')
  await expect(quickLine).toHaveValue('/taxi 12')
  await page.keyboard.press('Enter')
  await expect(quickLine).toHaveValue('')
  expect(context.pages()).toHaveLength(tabs)
  await expect(page).toHaveURL(`${app.url}/`)
  await expect(balance).toHaveText('80.00 TMT')

  // Enter on the last cell of the grid keeps the edit and stays in the grid.
  const grid = page.getByRole('grid', { name: 'Just entered' })
  await expect(grid.getByRole('row')).toHaveCount(3)
  await prefix(page, '2')
  await page.keyboard.press('j')
  for (let cell = 0; cell < 3; cell++) {
    await page.keyboard.press('ArrowRight')
  }
  await expect(grid.getByRole('gridcell', { name: '−12.00 TMT', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Edit amount')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('13')
  await page.keyboard.press('Enter')
  await expect(balance).toHaveText('79.00 TMT')
  await expect(lastAmount).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(lastAmount).toBeFocused()

  // A word typed with the list active changes nothing.
  await prefix(page, '1')
  const first = page.getByRole('button', { name: /Cash −(8|13).00 TMT/ }).first()
  await expect(first).toBeFocused()
  await page.keyboard.type('wildcats unduly')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await expect(balance).toHaveText('79.00 TMT')
  await expect(food).toBeVisible()

  // Into the details and back.
  await food.focus()
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  await page.keyboard.press('h')
  await expect(food).toBeFocused()

  // Delete and undo, with the prefix.
  await prefix(page, 'x')
  await expect(page.getByText('Transaction deleted.')).toBeVisible()
  await expect(balance).toHaveText('87.00 TMT')
  await prefix(page, 'u')
  await expect(balance).toHaveText('79.00 TMT')
  await expect(food).toBeVisible()

  // Step through the panes: the list and the details, then while adding the list, the grid and
  // the quick line.
  await food.focus()
  await page.keyboard.press('Enter')
  await prefix(page, 'Tab')
  await expect(food).toBeFocused()
  await prefix(page, 'Tab')
  await expect(details.getByRole('gridcell', { selected: true })).toBeFocused()
  await prefix(page, '3')
  await expect(quickLine).toBeFocused()
  await prefix(page, 'Tab')
  await expect(food).toBeFocused()
  await prefix(page, 'Tab')
  await expect(lastAmount).toBeFocused()
  await prefix(page, 'Tab')
  await expect(quickLine).toBeFocused()
  await prefix(page, 'Shift+Tab')
  await expect(lastAmount).toBeFocused()

  await prefix(page, 'w')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Cash/ })).toBeFocused()

  // The key of Debts deletes nothing, also with a transaction chosen.
  await prefix(page, 't')
  await food.focus()
  await page.keyboard.press('Enter')
  await expect(details.getByRole('gridcell', { selected: true })).toBeFocused()
  await prefix(page, 'd')
  await expect(page.getByRole('heading', { name: 'Debts' })).toBeVisible()
  await prefix(page, 't')
  await expect(balance).toHaveText('79.00 TMT')
  await expect(food).toBeVisible()
})
