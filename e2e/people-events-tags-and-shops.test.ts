import type { Page } from '@playwright/test'
import { continueWithTmt, expect, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const readsAs = (page: Page) => page.getByRole('region', { name: 'Reads as' })

/** Types a marker and a name that does not exist yet, and takes "Create …" with Tab. */
async function create(page: Page, typed: string, shown: string) {
  await quickLine(page).pressSequentially(typed)
  await page.keyboard.press('Tab')
  // The line ends with a space only once the name has been made and taken.
  await expect(quickLine(page)).toHaveValue(/ $/)
  await expect(readsAs(page)).toContainText(shown)
}

async function addWallet(page: Page, name: string, opening: string) {
  await page.keyboard.press('Control+b')
  await page.keyboard.press('n')
  await page.keyboard.type(name)
  await page.getByLabel('Opening balance').fill(opening)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

test('saves people and tags from the quick line and merges people with no connection', async ({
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
  await expect(page.getByRole('heading', { name: 'Choose your main currency' })).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)

  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await continueWithTmt(page)
  await addWallet(page, 'Cash', '100')
  await page.keyboard.press('Control+b')
  await page.keyboard.press('t')
  await expect(page.getByRole('heading', { name: 'Transactions' })).toBeVisible()
  await expect(quickLine(page)).toBeFocused()

  await create(page, '@wife', '@wife')
  await create(page, ' @son', '@wife @son')
  await create(page, ' #home', '#home')
  await create(page, ' #kids', '#home #kids')
  await quickLine(page).pressSequentially(' /food 25')
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
  await expect(page.getByRole('button', { name: /^Food @son @wife · #home #kids/ })).toBeVisible()

  // A name that exists is taken from the list, so the second line makes no new entry.
  await quickLine(page).pressSequentially('@wife 10')
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
  await expect(page.getByRole('button', { name: /−10.00 TMT/ })).toContainText('@wife')

  // Merge the son into the wife: the line that had both keeps one link.
  await page.getByRole('link', { name: /^Lists/ }).click()
  await expect(page.getByRole('heading', { name: 'Lists' })).toBeVisible()
  await page.getByRole('button', { name: /^@son/ }).click()
  await page.getByRole('button', { name: 'Merge', exact: true }).click()
  await page.getByLabel('Merge into').click()
  await page.getByRole('option', { name: 'wife' }).click()
  await page.getByRole('button', { name: 'Merge into wife' }).click()
  await expect(page.getByText('“son” merged into “wife”.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^@son/ })).toBeHidden()
  await expect(page.getByRole('button', { name: /^@wife\s*2$/ })).toBeVisible()

  await page.getByRole('link', { name: /^Transactions/ }).click()
  await expect(page.getByRole('button', { name: /^Food @wife · #home #kids/ })).toBeVisible()
  await context.close()
})
