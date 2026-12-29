import type { Page } from '@playwright/test'
import { continueWithTmt, expect, openMain, test } from './server'

/** Opens the app on a new database, answers the first start question and lands on Wallets. */
async function start(page: Page, url: string) {
  await page.goto(url)
  await continueWithTmt(page)
}

test('adds, shows and corrects wallets by keyboard, and shows them in another tab', async ({
  page,
  context,
  app,
  browserName,
}) => {
  await start(page, app.url)
  await expect(page.getByText('No wallets yet')).toBeVisible()
  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await openMain(other)
  await expect(other.getByText('No wallets yet')).toBeVisible()

  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await expect(page.getByLabel('Name')).toBeFocused()
  await expect(page.getByLabel('Currency')).toContainText('TMT')
  await page.keyboard.type('Cash')
  await page.getByLabel('Opening balance').fill('1840,5')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await expect(page.getByLabel('Total')).toHaveText('1,840.50 TMT')

  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('Dollars')
  await page.getByLabel('Currency').click()
  await page.getByRole('option', { name: /^USD/ }).click()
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

  await page.getByLabel('Name').fill('Dollar box')
  await page.getByLabel('Opening balance').fill('')
  // Safari moves to a button only with Option held.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  const save = page.getByRole('button', { name: 'Save' })
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(other.getByRole('button', { name: /Dollar box/ })).toContainText('0.00 USD')
  // Save is disabled while it saves, and keeps the keyboard through that.
  await expect(save).toBeEnabled()
  await expect(save).toBeFocused()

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
    await page.keyboard.press('Control+b')
    await page.keyboard.press('n')
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await openMain(other)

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

  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('Jar')
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => names(await order(page)))
    .toEqual(['Cash', 'Savings', 'Card', 'Jar'])
})

test('opens Wallets with the prefix and w, and lists its keys in the palette and the dialog', async ({
  page,
  app,
}) => {
  await start(page, app.url)
  await page.keyboard.press('Control+b')
  await page.keyboard.press('t')
  await expect(page.getByText('No transactions this month.')).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('w')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()

  await page.keyboard.press('Control+b')
  await page.keyboard.press('s')
  await page.getByRole('button', { name: 'Show' }).click()
  const shortcuts = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(shortcuts.getByText('New wallet')).toBeVisible()
  await expect(shortcuts.getByText('Choose the wallet above, in the list')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(shortcuts).toBeHidden()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await page.keyboard.press('w')
  await expect(page.getByText('No wallets yet')).toBeVisible()
  await expect(page.getByLabel('Name')).toBeHidden()
  await page.keyboard.press('Control+b')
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
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBe(0)

  // The select of the list's header offers the long name too.
  await page.getByRole('link', { name: 'Transactions' }).click()
  await expect(page.getByLabel('Wallet shown')).toContainText('A wallet')
  expect(await overflow()).toBe(0)
  // At laptop width the list has a column of its own, which the pane beside it would cover.
  await page.setViewportSize({ width: 1280, height: 800 })
  const column = await page.getByRole('region', { name: 'Add', exact: true }).boundingBox()
  const add = await page.getByLabel('Wallet shown').boundingBox()
  expect(add!.x + add!.width).toBeLessThan(column!.x)
})

test('archives, brings back, deletes and undoes by keyboard, and keeps it after a restart', async ({
  page,
  app,
}) => {
  await start(page, app.url)
  const add = async (name: string, balance = '') => {
    await page.keyboard.press('Control+b')
    await page.keyboard.press('n')
    await page.keyboard.type(name)
    await page.getByLabel('Opening balance').fill(balance)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  await add('Cash', '10')
  await add('Card')
  await add('Jar')
  const message = page.getByRole('status')

  await page.getByRole('button', { name: 'Archive' }).click()
  await expect(message).toContainText('Wallet archived.')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(message).toBeEmpty()

  await page.getByRole('button', { name: /Cash/ }).click()
  await page.getByRole('button', { name: 'Archive' }).click()
  await expect(message).toContainText('A wallet with money in it cannot be archived')
  await expect(page.getByText('Another wallet already has this name.')).toBeHidden()
  await expect(message.getByRole('button', { name: 'Undo' })).toBeHidden()

  await page.getByRole('button', { name: /Card/ }).click()
  await page.getByRole('button', { name: 'Archive' }).click()
  await expect(page.getByText('Archived (1)')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Bring back' })).toBeVisible()
  await expect(page.getByLabel('Name')).toBeHidden()

  await page.reload()
  await expect(page.getByText('Archived (1)')).toBeVisible()
  await page.getByText('Archived (1)').click()
  await page.getByRole('button', { name: /Card/ }).click()
  await expect(page.getByLabel('Name')).toBeHidden()

  // The name still counts as used while the wallet is archived.
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('card')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Another wallet already has this name.')).toBeVisible()

  await page.getByRole('button', { name: /Card/ }).click()
  await page.getByRole('button', { name: 'Bring back' }).click()
  await expect(page.getByText('Archived (')).toBeHidden()
  await expect(page.getByRole('list').getByRole('button')).toHaveCount(3)

  // Delete and undo with the keyboard alone, through the palette.
  await page.getByRole('button', { name: /Jar/ }).focus()
  await page.keyboard.press('ArrowUp')
  // Not offered until the app knows that nothing uses the wallet.
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('delete wallet')
  await page.keyboard.press('Enter')
  await expect(message).toContainText('Wallet deleted.')
  await expect(page.getByRole('button', { name: /Card/ })).toBeHidden()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('undo')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /Card/ })).toBeVisible()
  await expect(message).toBeEmpty()

  await page.getByRole('button', { name: /Card/ }).click()
  // Dimmed, so not to be focused, until the app knows that nothing uses the wallet.
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await page.getByRole('button', { name: 'Delete' }).focus()
  await page.keyboard.press('Enter')
  await expect(message).toContainText('Wallet deleted.')
  await message.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /Card/ })).toBeVisible()

  await page.getByRole('button', { name: /Card/ }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('button', { name: /Card/ })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button', { name: /Jar/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Card/ })).toBeHidden()
})

test('puts the keyboard in the list after a button deleted the wallet', async ({ page, app }) => {
  await start(page, app.url)
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
  await expect(page.getByLabel('Name')).toBeFocused()

  // Dimmed, so not to be focused, until the app knows that nothing uses the wallet.
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await page.getByRole('button', { name: 'Delete' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toContainText('Wallet deleted.')
  // With no wallet left, the list pane starts on New.
  await expect(page.getByRole('button', { name: /New/ })).toBeFocused()
})
