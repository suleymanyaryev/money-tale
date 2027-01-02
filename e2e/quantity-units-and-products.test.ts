import type { Locator, Page } from '@playwright/test'
import { prefix } from './keys'
import { createFirstProfile, expect, openMain, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const readsAs = (page: Page) => page.getByRole('region', { name: 'Reads as' })
const persilRow = (page: Page) =>
  page.getByRole('button', { name: /^persil 3kg 2 pack \(3 kg\) Cash −370.00 TMT/ })
const picked = (page: Page) =>
  page.getByRole('listbox', { name: 'Suggestions' }).getByRole('option', { selected: true })

/** Presses the key until the element has the keyboard, and fails when it never comes there. */
async function pressUntilFocused(page: Page, key: string, element: Locator) {
  await expect(element).toBeVisible()
  await expect(async () => {
    await page.keyboard.press(key)
    await expect(element).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
}

/** Takes "Create …" with Tab, and waits until the line reads the new name. */
async function takeCreate(page: Page, left: string) {
  await page.keyboard.press('Tab')
  await expect(quickLine(page)).toHaveValue(left)
  await expect(quickLine(page)).toBeFocused()
  await expect(page.getByText(/no unit/)).toHaveCount(0)
  await expect(readsAs(page).getByTitle('new', { exact: true })).toHaveCount(0)
}

/** Makes the first profile with one wallet, by keyboard. The app is opened already. */
async function startWithCash(page: Page) {
  await createFirstProfile(page)
  await expect(page.getByLabel(/^TMT/)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
}

/** Presses Enter, then waits until the line is saved and the input is empty. */
async function enter(page: Page) {
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

test('buys by weight and by the pack, shows the last price after a restart and moves a product, with no connection and no mouse', async ({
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

  await startWithCash(page)
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()

  // By weight: the amount is worked out from the price of a kilogram.
  await page.keyboard.type('potato')
  await takeCreate(page, 'potato ')
  await page.keyboard.type('x1.21 kg *9.62')
  await expect(readsAs(page)).toContainText('11.64')
  await enter(page)
  await expect(page.getByRole('button', { name: /^potato 1.21 kg Cash −11.64 TMT/ })).toBeVisible()

  // By the pack: a new product under a new item, and a new unit.
  await page.keyboard.type('persil 3kg')
  await page.keyboard.press('ArrowUp')
  await expect(picked(page)).toHaveText('Create product “persil 3kg” of …')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Item of “persil 3kg”')).toBeFocused()
  await page.keyboard.type('washing powder')
  await takeCreate(page, 'persil 3kg ')
  await page.keyboard.type('x2 pack')
  await takeCreate(page, 'persil 3kg x2 pack ')
  await page.keyboard.type('(3 kg) 370')
  await enter(page)
  await expect(persilRow(page)).toBeVisible()

  // The item the product moves to later.
  await page.keyboard.type('detergent')
  await takeCreate(page, 'detergent ')
  await page.keyboard.type('20')
  await enter(page)
  await context.close()

  context = await launch()
  page = context.pages()[0]!
  await page.goto(app.url)
  await openMain(page)
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type('potato ')
  await expect(page.getByText(/^last 9\.62\/kg, \d+ \w+$/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(quickLine(page)).toHaveValue('')

  await prefix(page, 'i')
  await pressUntilFocused(page, 'ArrowDown', page.getByRole('button', { name: /^washing powder/ }))
  await page.keyboard.press('Enter')
  await pressUntilFocused(page, 'Tab', page.getByRole('button', { name: 'Move persil 3kg' }))
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Move “persil 3kg” to')).toBeFocused()
  await page.keyboard.type('deter')
  await page.keyboard.press('Enter')
  await expect(page.getByText('“persil 3kg” moved to “detergent”.')).toBeVisible()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, '1')
  await pressUntilFocused(page, 'ArrowDown', persilRow(page))
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('row', { name: /^Item detergent/ })).toBeVisible()
  await expect(details.getByRole('row', { name: /^Product persil 3kg/ })).toBeVisible()
  await context.close()
})

test('sets up an item, a child item, a product and its unit on the Items page, then buys it, with no mouse', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await startWithCash(page)
  const list = page.getByRole('region', { name: 'Items' })
  const name = page.getByLabel('Name', { exact: true })

  await prefix(page, 'i')
  await expect(list.getByText(/^No items yet/)).toBeVisible()
  await prefix(page, 'n')
  await expect(name).toBeFocused()
  await page.keyboard.type('Beverage')
  await page.keyboard.press('Enter')
  await expect(list.getByRole('button', { name: /^Beverage/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Products of Beverage' })).toBeVisible()
  // The form of the new item is the same one, so the keyboard is not lost.
  await expect(name).toBeFocused()

  // Beverage has no children yet, so it is not filled in as the parent.
  await prefix(page, 'n')
  await expect(page.getByRole('heading', { name: 'New item' })).toBeVisible()
  await expect(name).toBeFocused()
  await page.keyboard.type('Cola')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('combobox', { name: 'Parent' })).toBeFocused()
  await page.keyboard.type('bev')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('combobox', { name: 'Parent' })).toHaveValue('Beverage')
  await pressUntilFocused(page, 'Tab', page.getByRole('button', { name: 'Add item' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Products of Cola' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save' })).toBeFocused()
  await expect(list.getByRole('button')).toHaveText([/New/, /^Beverage/, /^Cola/])

  await prefix(page, 'p')
  await expect(page.getByLabel('Name of the new product')).toBeFocused()
  await page.keyboard.type('Pepsi 0.5l')
  await page.keyboard.press('Enter')
  const usual = page.getByLabel('Usual unit and size of Pepsi 0.5l')
  await expect(usual).toBeFocused()
  await page.keyboard.type('bottle (0.5 l)')
  await page.keyboard.press('Enter')
  const unitOffer = page.getByRole('button', { name: 'Create unit “bottle”' })
  await expect(unitOffer).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(unitOffer).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(unitOffer).toBeHidden()
  await expect(usual).toHaveValue('bottle (0.5 l)')
  await expect(usual).toBeFocused()

  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await page.keyboard.type('pepsi 0.5l x4 20')
  await expect(readsAs(page)).toContainText('Cola')
  await enter(page)
  const bought = page.getByRole('button', {
    name: /^Pepsi 0.5l 4 bottle \(0.5 l\) Cash −20.00 TMT/,
  })
  await expect(bought).toBeVisible()
  await prefix(page, '1')
  await pressUntilFocused(page, 'ArrowDown', bought)
  await page.keyboard.press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('row', { name: /^Item Cola/ })).toBeVisible()
  await expect(details.getByRole('row', { name: /^Product Pepsi 0.5l/ })).toBeVisible()

  await prefix(page, 'i')
  await expect(list.getByRole('button', { name: /^Cola/ })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByText(/^Beverage has items under it/)).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('button', { name: 'Delete Pepsi 0.5l' })).toBeDisabled()
})

test('adds an item and a product on a phone, and deletes both again with Undo', async ({
  page,
  app,
}) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto(app.url)
  await startWithCash(page)
  await page.getByRole('link', { name: 'Items' }).click()
  const newItem = page.getByRole('button', { name: 'New', exact: true })
  await newItem.click()
  await expect(page.getByRole('heading', { name: 'New item' })).toBeVisible()
  await expect(newItem).toBeHidden()
  await page.getByRole('button', { name: 'Items' }).click()
  await expect(newItem).toBeVisible()
  await expect(page.getByRole('heading', { name: 'New item' })).toBeHidden()

  await newItem.click()
  await page.getByLabel('Name', { exact: true }).fill('Cola')
  await page.getByRole('button', { name: 'Add item' }).click()
  await page.getByRole('button', { name: 'New product' }).click()
  await page.getByLabel('Name of the new product').fill('Pepsi 0.5l')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Usual unit and size of Pepsi 0.5l')).toBeFocused()

  const itemDelete = page.getByRole('button', { name: 'Delete', exact: true })
  const productDelete = page.getByRole('button', { name: 'Delete Pepsi 0.5l' })
  const undo = page.getByRole('button', { name: 'Undo' })
  await expect(itemDelete).toBeDisabled()
  await productDelete.click()
  await expect(productDelete).toBeHidden()
  await undo.click()
  await expect(productDelete).toBeVisible()
  await productDelete.click()
  await expect(itemDelete).toBeEnabled()
  // By its key, as the message with Undo lies over it for some seconds.
  await itemDelete.press('Enter')
  await expect(page.getByText(/^No items yet/)).toBeVisible()
  await undo.click()
  await expect(page.getByRole('button', { name: /^Cola/ })).toBeVisible()
})

test('leaves an open cell of the products with a click on Merge or Delete, which is not lost', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await startWithCash(page)
  await prefix(page, 'i')
  for (const name of ['Potato', 'Cola']) {
    await prefix(page, 'n')
    await expect(page.getByRole('heading', { name: 'New item' })).toBeVisible()
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: `Products of ${name}` })).toBeVisible()
  }
  await prefix(page, 'p')
  await page.keyboard.type('Pepsi')
  await page.keyboard.press('Enter')
  const unitCell = page.getByLabel('Usual unit and size of Pepsi')
  await expect(unitCell).toBeFocused()

  // Held as long as a hand holds it. What closes or opens meanwhile moves the button away.
  const press = { delay: 100 }
  const newRow = page.getByLabel('Name of the new product')
  const merge = page.getByRole('button', { name: 'Merge', exact: true })
  const mergeInto = page.getByLabel('Merge into')
  await prefix(page, 'p')
  await expect(newRow).toBeFocused()
  await merge.click(press)
  await expect(mergeInto).toBeVisible()
  await expect(newRow).toBeHidden()
  await page.getByRole('button', { name: 'Cancel' }).click()

  await unitCell.fill('bottle (0.5 l)')
  await merge.click(press)
  await expect(mergeInto).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create unit “bottle”' })).toBeVisible()

  await page.getByRole('button', { name: /^Potato/ }).click()
  await prefix(page, 'p')
  await expect(newRow).toBeFocused()
  await page.getByRole('button', { name: 'Delete', exact: true }).click(press)
  await expect(page.getByText('Item deleted.')).toBeVisible()
})

test('keeps what was typed in a cell of the products when a key opens another page', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await startWithCash(page)
  await prefix(page, 'i')
  await prefix(page, 'n')
  await expect(page.getByRole('heading', { name: 'New item' })).toBeVisible()
  await page.keyboard.type('Cola')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Products of Cola' })).toBeVisible()
  for (const name of ['Pepsi', 'Fanta']) {
    await prefix(page, 'p')
    await page.keyboard.type(name)
    await page.keyboard.press('Enter')
    await expect(page.getByLabel(`Usual unit and size of ${name}`)).toBeFocused()
  }

  const nameCell = page.getByLabel('Name of Pepsi')
  await nameCell.focus()
  await page.keyboard.press('End')
  await page.keyboard.type(' Max')
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, 'i')
  await expect(page.getByLabel('Name of Pepsi Max')).toHaveValue('Pepsi Max')

  // The new product too, which is added when its row is left.
  await prefix(page, 'p')
  await page.keyboard.type('Sprite')
  await prefix(page, 'w')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await prefix(page, 'i')
  await expect(page.getByLabel('Name of Sprite')).toHaveValue('Sprite')
  await expect(page.getByLabel('Name of the new product')).toBeHidden()

  // A name that is taken is not kept, and the other page says why.
  await page.getByLabel('Name of Fanta').fill('Sprite')
  await prefix(page, 't')
  await expect(page.getByText('Another product already has this name.')).toBeVisible()
  await prefix(page, 'i')
  await expect(page.getByLabel('Name of Fanta')).toHaveValue('Fanta')

  // The other cell too. Its answer comes before the page goes, and for a unit that does not exist
  // it is a reason that only reads beside the cell.
  const unitCell = page.getByLabel('Usual unit and size of Fanta')
  await unitCell.fill('crate')
  await prefix(page, 'w')
  await expect(
    page.getByText('The usual unit and size “crate” of Fanta was not saved: no unit.'),
  ).toBeVisible()
  await prefix(page, 'i')
  await expect(unitCell).toHaveValue('')

  // The palette leaves the cell as it opens, so the cell has its answer before the page goes.
  await unitCell.fill('box')
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('combobox', { name: 'Search commands' })).toBeFocused()
  await expect(page.getByText('no unit', { exact: true })).toBeAttached()
  await page.keyboard.type('wallets')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Wallets' })).toBeVisible()
  await expect(
    page.getByText('The usual unit and size “box” of Fanta was not saved: no unit.'),
  ).toBeVisible()
  await prefix(page, 'i')

  await unitCell.fill('pack')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Create unit “pack”' }).click()
  await expect(page.getByRole('button', { name: 'Create unit “pack”' })).toBeHidden()
  // Opened again, the cell has what is stored, and not what was typed.
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, 'i')
  await expect(unitCell).toHaveValue('pack')
  await unitCell.fill('')
  await prefix(page, 't')
  await expect(quickLine(page)).toBeFocused()
  await prefix(page, 'i')
  await expect(unitCell).toHaveValue('')
})
