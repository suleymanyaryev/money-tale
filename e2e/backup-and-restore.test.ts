import { readFile } from 'node:fs/promises'
import type { Page, TestInfo } from '@playwright/test'
import { expectWallets, prefix } from './keys'
import { continueWithTmt, createFirstProfile, expect, openMain, test } from './server'

const quickLine = (page: Page) => page.getByLabel('Quick line')
const list = (page: Page) => page.getByRole('region', { name: 'Transactions', exact: true })
const rows = (page: Page, name: RegExp) => list(page).getByRole('button', { name })
const balance = (page: Page) => page.getByLabel('Balance shown')
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Restore this backup?' })

async function enter(page: Page, line: string) {
  await page.keyboard.type(line)
  await page.keyboard.press('Enter')
  await expect(quickLine(page)).toHaveValue('')
}

async function command(page: Page, title: string) {
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type(title)
  await page.keyboard.press('Enter')
}

async function download(page: Page, info: TestInfo, act: () => Promise<unknown>) {
  const started = page.waitForEvent('download')
  await act()
  const file = await started
  const path = info.outputPath(file.suggestedFilename())
  await file.saveAs(path)
  return { name: file.suggestedFilename(), path, text: await readFile(path, 'utf8') }
}

async function choose(page: Page, path: string, open: () => Promise<unknown>) {
  const chooser = page.waitForEvent('filechooser')
  await open()
  const field = await chooser
  await field.setFiles(path)
}

const notes = (backup: { text: string }) =>
  (JSON.parse(backup.text) as { tables: { transactions: { note: string }[] } }).tables.transactions
    .map(({ note }) => note)
    .toSorted((a, b) => a.localeCompare(b))

const byteOrderMark = '\u{FEFF}'

async function expectFirstState(page: Page) {
  await expect(balance(page)).toHaveText('820.00 TMT')
  await expect(rows(page, /TMT/)).toHaveCount(3)
  await expect(rows(page, /ride to the airport/)).toContainText('−60.00 TMT')
  await expect(rows(page, /dinner/)).toContainText('−80.00 TMT')
}

test('backs up, restores and exports with no connection and no mouse, and restores the file on a phone', async ({
  browserName,
  playwright,
  app,
}, info) => {
  const launch = (profile: string, viewport?: { width: number; height: number }) =>
    playwright[browserName].launchPersistentContext(info.outputPath(profile), {
      channel: info.project.use.channel,
      ...(viewport && { viewport }),
    })
  // The phone is another device. Another host name keeps its data apart, as WebKit keeps one
  // database per origin across profiles.
  const phoneUrl = app.url.replace('://', '://phone.')
  const phoneContext = await launch('phone-profile', { width: 375, height: 700 })
  const phone = phoneContext.pages()[0]!
  await phone.goto(phoneUrl)
  await phone.evaluate(() => navigator.serviceWorker.ready)

  const context = await launch('offline-profile')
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
  await enter(page, '/taxi 40 ; ride home')
  await enter(page, '/food 80 ; dinner')
  await expectFirstState(page)

  const today = await page.evaluate(() => new Date().toLocaleDateString('en-CA'))
  const backup = await download(page, info, () => command(page, 'Back up now'))
  expect(backup.name).toBe(`money-tale-${today}.json`)
  expect(notes(backup)).toEqual(['dinner', 'ride home', 'ride to the airport'])
  const { format, tables } = JSON.parse(backup.text) as { format: string; tables: object }
  expect(format).toBe('money-tale-backup')
  expect(Object.keys(tables)).toContain('data_settings')
  expect(Object.keys(tables)).not.toContain('settings')
  expect(Object.keys(tables)).not.toContain('app_meta')

  // Change one line and delete another.
  await rows(page, /ride to the airport/).press('Enter')
  const details = page.getByRole('grid', { name: 'Fields' })
  await expect(details.getByRole('gridcell').first()).toBeFocused()
  const amount = details
    .getByRole('row', { name: /^Amount/ })
    .getByRole('gridcell')
    .first()
  await expect(async () => {
    await page.keyboard.press('j')
    await expect(amount).toBeFocused({ timeout: 200 })
  }).toPass({ intervals: [0] })
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Edit amount')).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('75')
  await page.keyboard.press('Enter')
  await expect(rows(page, /ride to the airport/)).toContainText('−75.00 TMT')
  await rows(page, /dinner/).focus()
  await prefix(page, 'x')
  await expect(rows(page, /dinner/)).toHaveCount(0)
  await expect(balance(page)).toHaveText('885.00 TMT')

  // Restore the file through its summary, and receive the safety copy.
  await prefix(page, 's')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await choose(page, backup.path, () => command(page, 'Restore a backup'))
  const summary = dialog(page)
  await expect(summary.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await expect(summary).toContainText('A safety copy of the data you have now is downloaded first.')
  await expect(summary.getByRole('definition').nth(1)).toHaveText('3')
  await expect(summary.getByRole('listitem')).toHaveText(['cash820.00 TMT'])
  // Safari moves to a button only with Option held.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(summary.getByRole('button', { name: 'Restore' })).toBeFocused()
  const safetyCopy = await download(page, info, () => page.keyboard.press('Enter'))
  expect(safetyCopy.name).toBe(`money-tale-${today}-before-restore.json`)
  expect(notes(safetyCopy)).toEqual(['ride home', 'ride to the airport'])
  await expect(summary).toBeHidden()
  // The message outlives the page, which starts over, and offers no Undo of the delete before.
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Undo/ })).toBeHidden()

  await prefix(page, 't')
  await expectFirstState(page)
  await page.reload()
  await expectFirstState(page)

  // A search, as a CSV file.
  await prefix(page, '/')
  await page.keyboard.type('ride')
  await page.keyboard.press('Enter')
  await expect(list(page).getByText('2 matches')).toBeVisible()
  const csv = await download(page, info, () => command(page, 'Export the matches as CSV'))
  expect(csv.name).toBe(`money-tale-transactions-${today}.csv`)
  expect(csv.text).toBe(
    [
      `${byteOrderMark}date,wallet,amount,currency,category,parent category,item,product,quantity,unit,size,size unit,people,tags,event,shop,note,to finish,period start,period end,original amount,original currency,rate,receipt id,transfer id`,
      `${today},cash,-60.00,TMT,Taxi,Transport,,,,,,,,,,,ride to the airport,,,,,,1,,`,
      `${today},cash,-40.00,TMT,Taxi,Transport,,,,,,,,,,,ride home,,,,,,1,,`,
      '',
    ].join('\r\n'),
  )
  await context.close()

  // The same file on the phone, at its first start. It is empty, so nothing is saved first, and the
  // main currency comes with the file.
  await phone.goto(phoneUrl)
  await createFirstProfile(phone)
  await expect(phone.getByRole('heading', { name: 'Choose your main currency' })).toBeVisible()
  await choose(phone, backup.path, () =>
    phone.getByRole('button', { name: 'Restore a backup' }).click(),
  )
  await expect(dialog(phone).getByRole('listitem')).toHaveText(['cash820.00 TMT'])
  await expect(dialog(phone)).not.toContainText('safety copy')
  await dialog(phone).getByRole('button', { name: 'Restore' }).click()
  await expect(dialog(phone)).toBeHidden()
  await expect(phone.getByText('Backup restored.')).toBeVisible()
  const tabs = phone.getByRole('navigation', { name: 'Main' })
  await expect(rows(phone, /ride to the airport/)).toContainText('−60.00 TMT')
  await expect(rows(phone, /dinner/)).toContainText('−80.00 TMT')
  await tabs.getByRole('link', { name: 'Wallets' }).click()
  await expect(phone.getByRole('button', { name: /^cash/ })).toContainText('820.00 TMT')
  await phoneContext.close()
})

test('restores in one tab while another has rows of a wallet that the file lacks', async ({
  context,
  app,
}, info) => {
  const first = context.pages()[0]!
  await first.goto(app.url)
  await continueWithTmt(first)
  const addWallet = async (name: string) => {
    await prefix(first, 'n')
    await first.keyboard.type(name)
    await first.keyboard.press('Enter')
    await expect(first.getByRole('heading', { name })).toBeVisible()
  }
  await addWallet('cash')
  const backup = await download(first, info, () => command(first, 'Back up now'))
  await addWallet('card')
  await prefix(first, 't')
  await expect(quickLine(first)).toBeFocused()
  await enter(first, '$card /taxi 10 ; ride on the card')
  await expect(rows(first, /ride on the card/)).toBeVisible()

  const second = await context.newPage()
  await second.goto(`${app.url}/settings`)
  await openMain(second)
  await choose(second, backup.path, () =>
    second.getByRole('button', { name: 'Restore a backup' }).click(),
  )
  await download(second, info, () =>
    dialog(second).getByRole('button', { name: 'Restore' }).click(),
  )
  await expect(dialog(second)).toBeHidden()

  await first.bringToFront()
  await expect(first.getByText('No transactions this month.')).toBeVisible()
  await expectWallets(first, ['cash 0.00 TMT'])
  await expect(quickLine(first)).toBeVisible()
})
