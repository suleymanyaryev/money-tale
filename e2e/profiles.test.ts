/* What `evaluate` takes runs in the page, which has the globals of a browser. */
/* eslint-disable unicorn/isolated-functions */
import type { Page } from '@playwright/test'
import { prefix } from './keys'
import { continueWithTmt, expect, openMain, test } from './server'

interface ProfileList {
  profiles: { id: string; name: string; file: string }[]
}

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const question = (page: Page) => heading(page, 'Choose your main currency')

/** What the browser keeps of the profiles. */
const kept = (page: Page) =>
  page.evaluate(async () => {
    const root = await navigator.storage.getDirectory()
    const files = await Array.fromAsync(root.keys())
    return {
      list: JSON.parse(localStorage.getItem('profiles') ?? 'null') as ProfileList | null,
      open: sessionStorage.getItem('profile'),
      files,
    }
  })

test('asks for a first profile by name, and writes nothing before it is created', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  const name = page.getByLabel('Name')
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('Main')
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeHidden()
  expect(await kept(page)).toEqual({ list: null, open: null, files: [] })

  // The name is selected, so one key empties the field.
  await page.keyboard.press('Delete')
  await expect(name).toHaveValue('')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Give the profile a name')).toBeVisible()
  await page.keyboard.type(' '.repeat(3))
  await page.keyboard.press('Enter')
  await expect(page.getByText('Give the profile a name')).toBeVisible()
  expect(await kept(page)).toEqual({ list: null, open: null, files: [] })

  await page.keyboard.type('Real ')
  await page.keyboard.press('Enter')
  await expect(question(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Restore a backup' })).toBeVisible()
  const { list, files } = await kept(page)
  const { id } = list!.profiles[0]!
  expect(list!.profiles).toEqual([{ id, name: 'Real', file: `${id}.db` }])
  expect(files).toContain(`${id}.db`)
  expect(files).not.toContain('money-tale.db')
})

/** Puts the data where the version before profiles kept it, with no list and no open profile. */
async function goBackToBeforeProfiles(page: Page, url: string) {
  // A page of the same site that does not hold the database.
  await page.goto(`${url}/icons/app-icon-rounded-192.png`)
  await page.evaluate(async () => {
    const { profiles } = JSON.parse(localStorage.getItem('profiles')!) as ProfileList
    const root = await navigator.storage.getDirectory()
    for (const suffix of ['', '-journal', '-wal']) {
      const from = await root.getFileHandle(profiles[0]!.file + suffix).catch(() => null)
      if (!from) {
        continue
      }
      const content = await from.getFile()
      const to = await root.getFileHandle(`money-tale.db${suffix}`, { create: true })
      await content.stream().pipeTo(await to.createWritable())
    }
    localStorage.removeItem('profiles')
    sessionStorage.removeItem('profile')
  })
}

test('shows the data from before profiles as "Main", with everything in it', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await prefix(page, 'n')
  await page.keyboard.type('Cash')
  await page.getByLabel('Opening balance').fill('100')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Cash')).toBeVisible()
  await prefix(page, 't')
  const quickLine = page.getByRole('textbox', { name: 'Quick line' })
  await quickLine.fill('/taxi 30 ; before profiles')
  await quickLine.press('Enter')
  // Saved, as the line is empty only then.
  await expect(quickLine).toHaveValue('')

  await goBackToBeforeProfiles(page, app.url)
  await page.goto(app.url)

  await expect(heading(page, 'Choose a profile')).toBeVisible()
  const { list } = await kept(page)
  expect(list).toEqual({
    profiles: [{ id: 'main', name: 'Main', file: 'money-tale.db' }],
  })
  await openMain(page)
  await expect(page.getByText('before profiles').first()).toBeVisible()
  await prefix(page, 'w')
  await expect(page.getByRole('button', { name: /^Cash/ })).toContainText('70.00 TMT')
})

test('stays in a profile over a refresh, and asks which one in a new tab', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await page.goto(`${app.url}/settings`)
  await page.getByLabel('Dark').check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  // Stored, not just shown.
  await expect(page.getByRole('group', { name: 'Theme' })).toHaveAttribute('aria-busy', 'false')

  await page.goto(`${app.url}/debts`)
  await expect(heading(page, 'Debts')).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Debts')).toBeVisible()

  const other = await context.newPage()
  const asked: string[] = []
  other.on('request', (request) => {
    asked.push(request.url())
  })
  await other.goto(`${app.url}/debts`)
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await expect(other.locator('html')).toHaveAttribute('data-theme', 'dark')
  // Neither the code of the app nor SQLite: the database is created when they load.
  expect(asked.filter((url) => /open-app|sqlite|SQLite/.test(url))).toEqual([])
  expect(other.workers()).toEqual([])

  // A second row, to move to with the arrows and back.
  await other.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('profiles')!) as ProfileList
    list.profiles.push({ id: 'second', name: 'Second', file: 'second.db' })
    localStorage.setItem('profiles', JSON.stringify(list))
  })
  await other.reload()
  const main = other.getByRole('button', { name: 'Main', exact: true })
  await expect(main).toBeFocused()
  await other.keyboard.press('ArrowDown')
  await expect(other.getByRole('button', { name: 'Second', exact: true })).toBeFocused()
  await other.keyboard.press('ArrowUp')
  await openMain(other)
  await expect(heading(other, 'Debts')).toBeVisible()
  expect(new URL(other.url()).pathname).toBe('/debts')

  // The profile the tab has open is taken off the list.
  await other.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('profiles')!) as ProfileList
    list.profiles = list.profiles.filter(({ id }) => id === 'second')
    localStorage.setItem('profiles', JSON.stringify(list))
  })
  await other.reload()
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await expect(other.getByRole('button', { name: 'Second', exact: true })).toBeFocused()
})

/** Opening or creating a profile starts the page over, so a step after it would race the reload. */
async function reloadByEnter(page: Page) {
  const reloaded = page.waitForEvent('load')
  await page.keyboard.press('Enter')
  await reloaded
}

/** Makes "Testing" from the profile choice, and waits for its first start question. */
async function createTesting(page: Page) {
  await page.getByRole('button', { name: 'New profile' }).click()
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Testing')
  await reloadByEnter(page)
  await expect(question(page)).toBeVisible()
}

async function exitMain(page: Page) {
  await page.getByRole('button', { name: 'Exit Main', exact: true }).click()
  await expect(heading(page, 'Choose a profile')).toBeVisible()
}

async function addWallet(page: Page, name: string) {
  await prefix(page, 'n')
  await page.keyboard.type(name)
  await page.keyboard.press('Enter')
  await expect(heading(page, name)).toBeVisible()
}

async function enterLine(page: Page, line: string) {
  const quickLine = page.getByRole('textbox', { name: 'Quick line' })
  await quickLine.fill(line)
  await quickLine.press('Enter')
  // Saved, as the line is empty only then.
  await expect(quickLine).toHaveValue('')
}

const wallet = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name}`) })

test('makes a second profile that shares nothing with the first, also in two tabs', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')

  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  const main = other.getByRole('button', { name: 'Main', exact: true })
  await expect(main).toBeFocused()

  await other.getByRole('button', { name: 'New profile' }).click()
  await expect(other.getByLabel('Name')).toBeFocused()
  await expect(other.getByLabel('Name')).toHaveValue('')
  await other.getByRole('button', { name: 'Cancel' }).click()
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await expect(main).toBeFocused()

  await other.getByRole('button', { name: 'New profile' }).click()
  await other.getByLabel('Name').fill('main ')
  await other.keyboard.press('Enter')
  await expect(other.getByText('There is already a profile with this name')).toBeVisible()
  const { list } = await kept(other)
  expect(list!.profiles.map(({ name }) => name)).toEqual(['Main'])
  await other.getByRole('button', { name: 'Cancel' }).click()

  await createTesting(other)
  await other.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(other.getByText('No wallets yet')).toBeVisible()
  await addWallet(other, 'Card')
  await expect(wallet(other, 'Cash')).toBeHidden()
  await expect(wallet(page, 'Card')).toBeHidden()

  await prefix(page, 't')
  await prefix(other, 't')
  await enterLine(page, '/taxi 30 ; kept in Main')
  await enterLine(other, '/taxi 40 ; kept in Testing')
  // After a reload, so that each list is read from what was stored.
  await page.reload()
  await other.reload()
  await expect(page.getByText('kept in Main').first()).toBeVisible()
  await expect(page.getByText('kept in Testing')).toHaveCount(0)
  await expect(other.getByText('kept in Testing').first()).toBeVisible()
  await expect(other.getByText('kept in Main')).toHaveCount(0)

  // The one opened last has the focus, in a new tab too, and each still has only its own.
  const third = await context.newPage()
  await third.goto(`${app.url}/wallets`)
  await expect(third.getByRole('button', { name: 'Testing', exact: true })).toBeFocused()

  await exitMain(page)
  await expect(page.getByRole('button', { name: 'Testing', exact: true })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await reloadByEnter(page)
  await expect(page.getByText('kept in Main').first()).toBeVisible()
  await prefix(page, 'w')
  await expect(wallet(page, 'Cash')).toBeVisible()
  await expect(wallet(page, 'Card')).toBeHidden()

  await reloadByEnter(third)
  await expect(wallet(third, 'Card')).toBeVisible()
  await expect(wallet(third, 'Cash')).toBeHidden()
})

const theme = (page: Page) => page.locator('html')

async function chooseTheme(page: Page, name: 'Light' | 'Dark') {
  await page.getByLabel(name).check()
  // Stored, not just shown.
  await expect(page.getByRole('group', { name: 'Theme' })).toHaveAttribute('aria-busy', 'false')
}

test('keeps the theme and the fold of the sidebar with each profile', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await page.goto(`${app.url}/settings`)
  await chooseTheme(page, 'Dark')
  await page.getByRole('button', { name: 'Fold sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Unfold sidebar' })).toBeVisible()

  const other = await context.newPage()
  await other.goto(`${app.url}/settings`)
  // Before a profile is open, the theme last used on the device.
  await expect(theme(other)).toHaveAttribute('data-theme', 'dark')
  // A new profile follows the system from its first screen on, as a new app does.
  await createTesting(other)
  await expect(theme(other)).not.toHaveAttribute('data-theme')
  await other.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(other.getByRole('button', { name: 'Fold sidebar' })).toBeVisible()
  await other.goto(`${app.url}/settings`)
  await expect(other.getByLabel('Follow system')).toBeChecked()
  await chooseTheme(other, 'Light')
  await other.getByRole('button', { name: 'Fold sidebar' }).click()
  await other.getByRole('button', { name: 'Unfold sidebar' }).click()
  await expect(other.getByRole('button', { name: 'Fold sidebar' })).toBeVisible()

  await page.reload()
  await expect(page.getByLabel('Dark')).toBeChecked()
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Unfold sidebar' })).toBeVisible()

  await other.reload()
  await expect(other.getByLabel('Light')).toBeChecked()
  await expect(theme(other)).toHaveAttribute('data-theme', 'light')
  await expect(other.getByRole('button', { name: 'Fold sidebar' })).toBeVisible()
})

/** Marks the page, so that a later look can tell whether it was loaded again. */
const mark = (page: Page) => page.evaluate(() => Object.assign(globalThis, { marked: true }))
const marked = (page: Page) => page.evaluate(() => 'marked' in globalThis)

const address = (page: Page) => new URL(page.url()).pathname

test('closes the profile on Exit in every tab that has it open, and in no other', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')

  const second = await context.newPage()
  await second.goto(app.url)
  await openMain(second)
  await prefix(second, 't')

  const third = await context.newPage()
  await third.goto(`${app.url}/wallets`)
  await createTesting(third)
  await third.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(third.getByText('No wallets yet')).toBeVisible()
  await addWallet(third, 'Card')
  await mark(third)

  await second.getByRole('textbox', { name: 'Quick line' }).fill('/taxi 40 ; not entered yet')
  await exitMain(page)
  expect(address(page)).toBe('/')
  await expect(heading(second, 'Choose a profile')).toBeVisible()
  expect(address(second)).toBe('/')
  await expect(wallet(third, 'Card')).toBeVisible()
  expect(await marked(third)).toBe(true)

  await page.reload()
  await expect(heading(page, 'Choose a profile')).toBeVisible()
  const { open } = await kept(page)
  expect(open).toBeNull()

  // What the second tab held is there too.
  await page.getByRole('button', { name: 'Main', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Quick line' })).toHaveValue(
    '/taxi 40 ; not entered yet',
  )
})

test('keeps what was typed in the quick line right before Exit', async ({ page, app }) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  // With no wallet there is no quick line.
  await addWallet(page, 'Cash')
  await prefix(page, 't')
  await expect(page.getByRole('textbox', { name: 'Quick line' })).toBeFocused()

  // Typed and left in one go of the page, with each key still waiting to be written.
  const text = '/taxi 30 ; typed just before'
  const reloaded = page.waitForEvent('load')
  await page.evaluate((typed) => {
    const line = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Quick line"]')!
    // Set as the browser sets it, past the tracking of React, so that React hears each change.
    const { set } = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value') as {
      set: (this: HTMLTextAreaElement, value: string) => void
    }
    for (let end = 1; end <= typed.length; end++) {
      set.call(line, typed.slice(0, end))
      line.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const exitRow = document.querySelector<HTMLButtonElement>('button[title="Exit Main"]')!
    exitRow.click()
  }, text)
  await reloaded

  await openMain(page)
  await expect(page.getByRole('textbox', { name: 'Quick line' })).toHaveValue(text)
})

test('exits from Settings on a phone, and with the command', async ({ page, app }) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await page.goto(`${app.url}/debts`)
  await expect(heading(page, 'Debts')).toBeVisible()
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type('Exit profile')
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Choose a profile')).toBeVisible()
  expect(address(page)).toBe('/')

  await page.setViewportSize({ width: 375, height: 700 })
  await openMain(page)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Settings' })
    .click()
  await page.getByRole('button', { name: 'Exit', exact: true }).click()
  await expect(heading(page, 'Choose a profile')).toBeVisible()
  expect(address(page)).toBe('/')
})

test('does not bring the profile back with Back after an exit', async ({
  playwright,
  browserName,
  app,
}, info) => {
  // The browsers keep a page whole for Back. Playwright turns that off, and so does `no-store`.
  app.letPagesBeKept()
  const context = await playwright[browserName].launchPersistentContext(info.outputPath('kept'), {
    channel: info.project.use.channel,
    ignoreDefaultArgs: ['--disable-back-forward-cache'],
  })
  const page = context.pages()[0]!
  await page.goto(app.url)
  await continueWithTmt(page)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Debts' }).click()
  await expect(heading(page, 'Debts')).toBeVisible()
  await exitMain(page)

  // A page that was kept fires no load event.
  await page.goBack({ waitUntil: 'commit' })
  await expect(heading(page, 'Choose a profile')).toBeVisible()
  await expect(heading(page, 'Debts')).toBeHidden()
  await context.close()
})

/** WebKit goes on to a button with Alt held. */
const toNextButton = (browserName: string) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab')

const profileGroup = (page: Page) =>
  page.getByRole('heading', { name: 'Profile', exact: true }).locator('..')

/** Only the phone has the group. Reached by its link, so that the page is not loaded again. */
async function openPhoneSettings(page: Page) {
  await page.setViewportSize({ width: 375, height: 700 })
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Settings' })
    .click()
}

test('renames "Main" in its row, and a tab that has it open shows the new name', async ({
  page,
  context,
  browserName,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')
  await goBackToBeforeProfiles(page, app.url)
  await page.goto(app.url)
  await openMain(page)
  await expect(page.getByRole('button', { name: 'Exit Main', exact: true })).toBeVisible()
  await mark(page)

  const other = await context.newPage()
  await other.goto(app.url)
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  // A second profile, whose name is taken and which the arrows could move to.
  await other.evaluate(() => {
    const list = JSON.parse(localStorage.getItem('profiles')!) as ProfileList
    list.profiles.push({ id: 'second', name: 'Second', file: 'second.db' })
    localStorage.setItem('profiles', JSON.stringify(list))
  })
  await other.reload()
  const row = (name: string) => other.getByRole('button', { name, exact: true })
  const field = other.getByRole('textbox', { name: 'Name' })
  const menuItem = other.getByRole('menuitem', { name: 'Rename' })
  await expect(row('Main')).toBeFocused()

  // By keyboard alone.
  const tab = toNextButton(browserName)
  await other.keyboard.press(tab)
  await expect(row('Actions for Main')).toBeFocused()
  await other.keyboard.press('Enter')
  await expect(menuItem).toBeFocused()
  await other.keyboard.press('ArrowDown')
  await other.keyboard.press('Escape')
  await expect(menuItem).toBeHidden()
  await expect(row('Actions for Main')).toBeFocused()

  await other.keyboard.press('Enter')
  await expect(menuItem).toBeFocused()
  await other.keyboard.press('Enter')
  // The field stays: the Enter that chose Rename does not also save it.
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Main')
  // Over the selected name.
  await other.keyboard.type('second')
  await other.keyboard.press('ArrowDown')
  await expect(field).toBeFocused()
  await other.keyboard.press('Enter')
  await expect(other.getByText('There is already a profile with this name')).toBeVisible()
  await other.keyboard.press('Escape')
  await expect(row('Main')).toBeFocused()

  await other.keyboard.press(tab)
  await other.keyboard.press('Enter')
  await expect(menuItem).toBeFocused()
  await other.keyboard.press('Enter')
  await expect(field).toBeFocused()
  // Over the selected name.
  await other.keyboard.type('Home')
  await other.keyboard.press('Enter')
  await expect(row('Home')).toBeFocused()
  const { list, open } = await kept(other)
  expect(list!.profiles[0]).toEqual({ id: 'main', name: 'Home', file: 'money-tale.db' })
  expect(open).toBeNull()

  await expect(page.getByRole('button', { name: 'Exit Home', exact: true })).toBeVisible()
  await openPhoneSettings(page)
  await expect(profileGroup(page)).toContainText('Home')
  expect(await marked(page)).toBe(true)

  await reloadByEnter(other)
  await expect(other.getByRole('button', { name: 'Exit Home', exact: true })).toBeVisible()
  await prefix(other, 'w')
  await expect(wallet(other, 'Cash')).toBeVisible()
  await openPhoneSettings(other)
  await expect(profileGroup(other)).toContainText('Home')
})
