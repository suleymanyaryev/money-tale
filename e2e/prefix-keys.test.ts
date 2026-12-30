import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { continueWithTmt, expect, test } from './server'

/** What each page shows once the database has answered. */
const loaded = {
  t: 'No transactions this month.',
  w: 'Opening balance',
  f: 'So far you spent',
  c: 'Fees & charges',
  l: 'No people yet',
}

const pill = '.pointer-events-none.absolute.z-22'
const paneNumber = '.pointer-events-none.absolute.z-30.min-w-6'

/** The buttons, tabs and fields of the page, and the pills that are cut off or cover a pane number. */
const measured = (page: Page) =>
  page.evaluate(
    ([pillSelector, numberSelector]) => {
      const main = document.querySelector('main')!
      const boxes = [...main.querySelectorAll('button, a, select, input, summary')].map(
        (element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return [x, y, width, height].map((side) => Math.round(side)).join(' ')
        },
      )
      const pills = [...main.querySelectorAll(pillSelector)]
      const cut = pills.filter((pill) => {
        const inner = pill.getBoundingClientRect()
        for (let box = pill.parentElement; box; box = box.parentElement) {
          const outer = box.getBoundingClientRect()
          if (
            globalThis.getComputedStyle(box).overflowX !== 'visible' &&
            (inner.left < outer.left || inner.right > outer.right || inner.top < outer.top)
          ) {
            return true
          }
        }
        return false
      })
      const numbers = [...main.querySelectorAll(numberSelector)]
      const overNumber = pills.filter((pill) => {
        const inner = pill.getBoundingClientRect()
        return numbers.some((number) => {
          const outer = number.getBoundingClientRect()
          return (
            inner.left < outer.right &&
            inner.right > outer.left &&
            inner.top < outer.bottom &&
            inner.bottom > outer.top
          )
        })
      })
      return {
        boxes,
        pills: pills.length,
        cut: cut.map((pill) => pill.parentElement!.textContent),
        overNumber: overNumber.map((pill) => pill.textContent),
      }
    },
    [pill, paneNumber] as const,
  )

async function startWithWallet(page: Page, url: string) {
  await page.goto(url)
  await continueWithTmt(page)
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cash' })).toBeVisible()
}

test('the prefix keys of the panes reach their tabs, fields and months', async ({ page, app }) => {
  const current = page.locator('main [aria-current=page]')
  await startWithWallet(page, app.url)

  // Around the ends of the tabs, with the keyboard in the list of the tab that opens.
  await prefix(page, 'c')
  await expect(page.getByLabel('Expense')).toBeChecked()
  await prefix(page, '[')
  await expect(page.getByLabel('Income')).toBeChecked()
  await expect(page.locator('main [aria-pressed]:focus')).toHaveCount(1)
  await prefix(page, ']')
  await expect(page.getByLabel('Expense')).toBeChecked()
  await expect(page.locator('main [aria-pressed]:focus')).toHaveCount(1)
  await prefix(page, 'l')
  await expect(current).toBeVisible()
  const first = await current.textContent()
  await prefix(page, '[')
  await expect(current).not.toHaveText(first!)
  await prefix(page, ']')
  await expect(current).toHaveText(first!)

  await prefix(page, 't')
  const quickLine = page.getByLabel('Quick line')
  await expect(quickLine).toBeFocused()
  await prefix(page, '[')
  await expect(page.getByRole('button', { name: 'Last month', pressed: true })).toBeVisible()
  await expect(quickLine).toBeFocused()
  await prefix(page, ']')
  await expect(page.getByRole('button', { name: 'This month', pressed: true })).toBeVisible()
  await prefix(page, 'v')
  await expect(page.getByLabel('Wallet shown')).toBeFocused()

  // The palette gives the keyboard back when it closes, and the command has the last word.
  await prefix(page, '3')
  await page.keyboard.press('Control+k')
  await page.keyboard.type('choose the wallet')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Wallet shown')).toBeFocused()
})

test('arming the app moves nothing, cuts no key off and covers no pane number', async ({
  page,
  app,
}) => {
  await startWithWallet(page, app.url)

  const expectNothingMoves = async () => {
    const before = await measured(page)
    await page.keyboard.press('Control+b')
    await expect(page.locator(`main ${pill}`).first()).toBeVisible()
    const armed = await measured(page)
    expect(armed.pills).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    expect(before.pills).toBe(0)
    expect(armed.boxes).toEqual(before.boxes)
    expect(armed.cut).toEqual([])
    expect(armed.overNumber).toEqual([])
  }
  for (const [key, text] of Object.entries(loaded)) {
    await prefix(page, key)
    await expect(page.locator('main').getByText(text).first()).toBeVisible()
    await expectNothingMoves()
  }

  await prefix(page, 's')
  // Each of the three comes once the database has answered it.
  await expect(page.getByText('Add a rate for:')).toBeVisible()
  await expect(page.getByLabel('Reminder days')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Set up' })).toBeVisible()
  await expectNothingMoves()

  await prefix(page, '/')
  await expect(page.getByLabel('Search', { exact: true })).toBeFocused()
  await page.keyboard.type('taxi')
  await expect(page.getByText('0 matches')).toBeVisible()
  await expectNothingMoves()
})
