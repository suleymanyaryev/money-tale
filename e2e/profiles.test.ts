/* What `evaluate` takes runs in the page, which has the globals of a browser. */
/* eslint-disable unicorn/isolated-functions */
import type { Page } from '@playwright/test'
import { choose, command, download } from './files'
import { prefix } from './keys'
import { continueWithTmt, expect, openMain, test, tickNoPassword } from './server'

interface ProfileList {
  profiles: { id: string; name: string; file: string; password?: { salt: string } }[]
}

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const question = (page: Page) => heading(page, 'Choose your main currency')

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
  await expect(page.getByText('Type a password, or tick “No password”')).toBeVisible()
  expect(await kept(page)).toEqual({ list: null, open: null, files: [] })
  await tickNoPassword(page)
  await page.keyboard.press('Enter')
  await expect(question(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Restore a backup' })).toBeVisible()
  const { list, files } = await kept(page)
  const { id } = list!.profiles[0]!
  expect(list!.profiles).toEqual([{ id, name: 'Real', file: `${id}.db` }])
  expect(files).toContain(`${id}.db`)
  expect(files).not.toContain('money-tale.db')
})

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

async function createTesting(page: Page) {
  await page.getByRole('button', { name: 'New profile' }).click()
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Testing')
  await tickNoPassword(page)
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
  // Ten loads of the app in three tabs: in WebKit that has taken more than the 30 seconds of one test.
  test.slow()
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

test('exits by key, also while typing, and q alone still opens what to finish', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')
  await prefix(page, 't')
  await expect(page.getByRole('textbox', { name: 'Quick line' })).toBeFocused()
  await prefix(page, 'q')
  await expect(page).toHaveURL(/finish/i)

  await prefix(page, 'n')
  await expect(page.getByRole('textbox', { name: 'Quick line' })).toBeFocused()
  await prefix(page, 'Shift+Q')
  await expect(heading(page, 'Choose a profile')).toBeVisible()
  await expect(namedButton(page, 'Main')).toBeFocused()

  await prefix(page, 'n')
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(namedButton(page, 'Main')).toBeFocused()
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

async function createProtected(page: Page, password: string) {
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Password again').fill(password)
  const reloaded = page.waitForEvent('load')
  await page.keyboard.press('Enter')
  await reloaded
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(heading(page, 'Wallets')).toBeVisible()
}

const passwordField = (page: Page) => page.getByLabel('Password', { exact: true })
const lockedRow = (page: Page, name: string) =>
  page.getByRole('button', { name: `${name} Has a password`, exact: true })
const wrongPassword = (page: Page) => page.getByText('Wrong password. Nothing was opened.')

/** From the profile choice, where "Main" has the focus. */
async function openWithPassword(page: Page) {
  await expect(lockedRow(page, 'Main')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(passwordField(page)).toBeFocused()
  await page.keyboard.type('sesame')
  await reloadByEnter(page)
}

const storedFiles = (page: Page) =>
  page.evaluate(async () => {
    const files: { path: string; text: string }[] = []
    const read = async (folder: FileSystemDirectoryHandle, path: string) => {
      for await (const handle of folder.values()) {
        if (handle.kind === 'directory') {
          await read(handle, `${path}${handle.name}/`)
        } else {
          const file = await handle.getFile()
          const text = new TextDecoder('latin1').decode(await file.arrayBuffer())
          files.push({ path: path + handle.name, text })
        }
      }
    }
    await read(await navigator.storage.getDirectory(), '')
    return files
  })

async function holding(page: Page, text: string) {
  const files = await storedFiles(page)
  return files.filter((file) => file.text.includes(text)).map((file) => file.path)
}

async function addWalletAndNote(page: Page, wallet: string, note: string) {
  await addWallet(page, wallet)
  await prefix(page, 't')
  await enterLine(page, `/taxi 30 ; ${note}`)
}

test('keeps the data of a profile with a password unreadable in the storage', async ({
  page,
  app,
}) => {
  await page.goto(app.url)
  await createProtected(page, 'open sesame')
  await addWalletAndNote(page, 'Secret wallet', 'secret note')
  await page.reload()
  await expect(page.getByText('secret note').first()).toBeVisible()

  const { list, open } = await kept(page)
  const [profile] = list!.profiles
  const { key } = (JSON.parse(open!) as { encryption: { key: string } }).encryption
  // The file is there and holds something.
  const files = await storedFiles(page)
  expect(files.find(({ path }) => path === profile!.file)!.text.length).toBeGreaterThan(4096)
  for (const text of ['Secret wallet', 'secret note', 'SQLite format 3', 'open sesame', key]) {
    expect(await holding(page, text), text).toEqual([])
  }
  const stored = await page.evaluate(() => localStorage.getItem('profiles')!)
  expect(stored).not.toContain('open sesame')
  expect(stored).not.toContain(key)

  // The same search finds what is in a profile with no password, which is opened with no key.
  await exitMain(page)
  await createTesting(page)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(page.getByText('No wallets yet')).toBeVisible()
  await addWalletAndNote(page, 'Plain wallet', 'plain note')
  const { list: both } = await kept(page)
  const testing = both!.profiles[1]!
  expect(await holding(page, 'Plain wallet')).not.toEqual([])
  expect(await holding(page, 'plain note')).not.toEqual([])
  expect(await holding(page, 'SQLite format 3')).toContain(testing.file)
  expect(await holding(page, 'SQLite format 3')).not.toContain(profile!.file)
})

test('asks for the password, opens nothing for a wrong one, and stays in over a refresh', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await expect(page.getByLabel('Name')).toBeFocused()
  await expect(page.getByText('A forgotten password loses the data.')).toBeVisible()
  await passwordField(page).fill('sesame')
  await page.getByLabel('Password again').fill('sesam')
  await page.keyboard.press('Enter')
  await expect(page.getByText('The passwords differ')).toBeVisible()
  expect(await kept(page)).toEqual({ list: null, open: null, files: [] })

  await page.reload()
  await createProtected(page, 'sesame')
  await addWallet(page, 'Cash')

  const other = await context.newPage()
  const asked: string[] = []
  other.on('request', (request) => {
    asked.push(request.url())
  })
  await other.goto(`${app.url}/wallets`)
  await expect(lockedRow(other, 'Main')).toBeFocused()
  await other.keyboard.press('Enter')
  await expect(passwordField(other)).toBeFocused()
  await other.keyboard.press('Escape')
  await expect(passwordField(other)).toBeHidden()
  await expect(lockedRow(other, 'Main')).toBeFocused()

  await other.keyboard.press('Enter')
  await expect(passwordField(other)).toBeFocused()
  // No limit on tries.
  for (const password of ['open', 'Sesame', 'sesame ']) {
    await other.keyboard.type(password)
    await other.keyboard.press('Enter')
    await expect(wrongPassword(other)).toBeVisible()
    await expect(passwordField(other)).toBeFocused()
    await expect(passwordField(other)).toHaveValue(password)
    expect(
      await passwordField(other).evaluate((field: HTMLInputElement) =>
        field.value.slice(field.selectionStart!, field.selectionEnd!),
      ),
    ).toBe(password)
  }
  expect(asked.filter((url) => /open-app|sqlite|SQLite/.test(url))).toEqual([])
  expect(other.workers()).toEqual([])
  expect(await kept(other)).toMatchObject({ open: null })

  await other.keyboard.type('sesame')
  await reloadByEnter(other)
  await expect(wallet(other, 'Cash')).toBeVisible()
  // A second tab shows what the first one changes.
  await addWallet(page, 'Card')
  await expect(wallet(other, 'Card')).toBeVisible()

  await other.reload()
  await expect(wallet(other, 'Card')).toBeVisible()
  await page.reload()
  await expect(wallet(page, 'Card')).toBeVisible()

  await exitMain(page)
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await page.reload()
  await openWithPassword(page)
  await expect(heading(page, 'Wallets')).toBeHidden()
})

test('leaves no tab unlocked that missed the exit', async ({ page, context, app }) => {
  await page.goto(app.url)
  await createProtected(page, 'sesame')
  await addWallet(page, 'Cash')

  const discarded = await context.newPage()
  await discarded.goto(`${app.url}/wallets`)
  await openWithPassword(discarded)
  await expect(wallet(discarded, 'Cash')).toBeVisible()
  // As a tab that the browser discards to save memory: it keeps its storage, and none of its code
  // runs to hear of the exit.
  await discarded.goto(`${app.url}/icons/app-icon-rounded-192.png`)

  await exitMain(page)
  await openWithPassword(page)
  await expect(heading(page, 'Transactions')).toBeVisible()

  // Waking, it loads again from what it kept.
  await discarded.goto(`${app.url}/wallets`)
  await expect(heading(discarded, 'Choose a profile')).toBeVisible()
  expect(address(discarded)).toBe('/')
  expect(await kept(discarded)).toMatchObject({ open: null })

  // The tab that opened it after the exit stays in.
  await page.reload()
  await expect(heading(page, 'Transactions')).toBeVisible()
})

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
  for (const name of ['Second', 'New profile', 'Main']) {
    await other.keyboard.press('Tab')
    await expect(row(name)).toBeFocused()
  }
  await other.keyboard.press('Shift+Tab')
  await expect(row('New profile')).toBeFocused()
  await other.keyboard.press('Tab')
  // On the empty part of the page, far from every control.
  await other.mouse.click(5, 5)
  await expect(row('Main')).toBeFocused()
  await other.keyboard.press('ArrowDown')
  await expect(row('Second')).toBeFocused()
  await other.keyboard.press('ArrowUp')

  await prefix(other, 'e')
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

  // With the mouse, which leaves the menu for the profile.
  await row('Actions for Main').click()
  await expect(other.getByRole('menu')).toBeFocused()
  // Tab does not go to a profile behind the open menu.
  await other.keyboard.press('Tab')
  await expect(menuItem).toBeVisible()
  await other.keyboard.press('Escape')
  await expect(menuItem).toBeHidden()
  await expect(row('Main')).toBeFocused()
  await row('Actions for Main').click()
  await menuItem.click()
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

const restoreDialog = (page: Page, name: 'Protected backup' | 'Restore this backup?') =>
  page.getByRole('dialog', { name })
const backupPassword = (page: Page) => page.getByLabel('Password of this backup')

function read({ text }: { text: string }) {
  const { format } = JSON.parse(text) as { format: string }
  const shows = text.match(/Secret wallet|Later wallet|secret note|wallets|transactions/g)
  return { format, shows: [...new Set(shows)] }
}

test('protects the backups of a profile with a password, which any profile restores with it', async ({
  page,
  app,
}, info) => {
  await page.goto(app.url)
  await createProtected(page, 'sesame')
  await addWalletAndNote(page, 'Secret wallet', 'secret note')

  const today = await page.evaluate(() => new Date().toLocaleDateString('en-CA'))
  const backup = await download(page, info, () => command(page, 'Back up now'))
  expect(backup.name).toBe(`money-tale-${today}.json`)
  expect(read(backup)).toEqual({ format: 'money-tale-protected-backup', shows: [] })
  const { list } = await kept(page)
  const [main] = list!.profiles
  expect(JSON.parse(backup.text)).toMatchObject({
    version: 1,
    salt: main!.password!.salt,
  })

  // The CSV export stays readable.
  await prefix(page, '/')
  await page.keyboard.type('secret')
  await page.keyboard.press('Enter')
  await expect(page.getByText('1 match', { exact: true })).toBeVisible()
  const csv = await download(page, info, () => command(page, 'Export the matches as CSV'))
  expect(csv.text).toContain('Secret wallet')
  expect(csv.text).toContain('secret note')

  // In the profile the file came from, the password is asked too.
  await prefix(page, 'w')
  // The page is there, so that the keys of a new wallet are its own.
  await expect(wallet(page, 'Secret wallet')).toBeVisible()
  await addWallet(page, 'Later wallet')
  await page.goto(`${app.url}/settings`)
  await expect(heading(page, 'Settings')).toBeVisible()
  await choose(page, backup.path, () => command(page, 'Restore a backup'))
  await expect(backupPassword(page)).toBeFocused()
  await page.keyboard.type('sesame')
  await page.keyboard.press('Enter')
  const summary = restoreDialog(page, 'Restore this backup?')
  await expect(summary.getByRole('button', { name: 'Cancel' })).toBeFocused()
  const safetyCopy = await download(page, info, () =>
    summary.getByRole('button', { name: 'Restore' }).click(),
  )
  expect(safetyCopy.name).toBe(`money-tale-${today}-before-restore.json`)
  expect(read(safetyCopy)).toEqual({ format: 'money-tale-protected-backup', shows: [] })
  await expect(page.getByText('Backup restored.')).toBeVisible()

  // A profile without a password, from its first start screen.
  await exitMain(page)
  await createTesting(page)
  await choose(page, backup.path, () =>
    page.getByRole('button', { name: 'Restore a backup' }).click(),
  )
  const asked = restoreDialog(page, 'Protected backup')
  await expect(backupPassword(page)).toBeFocused()
  await expect(asked.getByRole('button', { name: 'Restore' })).toBeHidden()
  await page.keyboard.type('open')
  await page.keyboard.press('Enter')
  await expect(asked.getByText('Wrong password')).toBeVisible()
  await expect(backupPassword(page)).toBeFocused()
  await page.keyboard.type('sesame')
  await page.keyboard.press('Enter')
  await expect(summary.getByRole('listitem')).toHaveText(['Secret wallet−30.00 TMT'])
  await summary.getByRole('button', { name: 'Restore' }).click()
  await expect(summary).toBeHidden()
  await expect(page.getByText('Backup restored.')).toBeVisible()
  // The app mounts only now, so a key could come before it listens. A click waits for the link.
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Wallets' })
    .click()
  await expect(wallet(page, 'Secret wallet')).toBeVisible()
  await expect(wallet(page, 'Later wallet')).toBeHidden()

  // Here the data is readable, and so is the backup made of it.
  await addWallet(page, 'Plain wallet')
  const readable = await download(page, info, () => command(page, 'Back up now'))
  expect(read(readable)).toEqual({
    format: 'money-tale-backup',
    shows: ['wallets', 'Secret wallet', 'transactions', 'secret note'],
  })

  // Restored into the profile with a password, it is protected there.
  await page.getByRole('button', { name: 'Exit Testing', exact: true }).click()
  await lockedRow(page, 'Main').click()
  await passwordField(page).fill('sesame')
  await reloadByEnter(page)
  // The app is there, so that it hears the keys of the command.
  await expect(heading(page, 'Transactions')).toBeVisible()
  await choose(page, readable.path, () => command(page, 'Restore a backup'))
  await expect(summary).toBeVisible()
  await download(page, info, () => summary.getByRole('button', { name: 'Restore' }).click())
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await prefix(page, 'w')
  await expect(wallet(page, 'Plain wallet')).toBeVisible()
  const holders = await holding(page, 'Plain wallet')
  expect(holders.filter((path) => path.startsWith(main!.file))).toEqual([])
})

async function filesOf(page: Page, file: string) {
  const { files } = await kept(page)
  return files.filter((name) => name.startsWith(file))
}

const nameToConfirm = (page: Page) => page.getByRole('textbox', { name: /to confirm/ })
const deleteButton = (page: Page) => page.getByRole('button', { name: 'Delete', exact: true })
const namedButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** By keyboard, from the profile's row. */
async function askToDelete(page: Page, name: string, row = namedButton(page, name)) {
  await row.focus()
  await prefix(page, 'x')
  await expect(page.getByRole('dialog', { name: `Delete “${name}”?` })).toBeVisible()
  await expect(nameToConfirm(page)).toBeFocused()
}

test('deletes a profile that a second tab has open, and leaves the other one as it was', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')

  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await createTesting(other)
  await other.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(other.getByText('No wallets yet')).toBeVisible()
  await addWallet(other, 'Card')

  await exitMain(page)
  const { list } = await kept(page)
  const [main, testing] = list!.profiles
  // A tab of the profile that stays.
  const bystander = await context.newPage()
  await bystander.goto(`${app.url}/wallets`)
  await namedButton(bystander, 'Main').click()
  await expect(wallet(bystander, 'Cash')).toBeVisible()
  await mark(bystander)
  expect(await filesOf(page, testing!.file)).toContain(testing!.file)

  await askToDelete(page, 'Testing')
  await expect(page.getByRole('dialog')).toContainText(
    'Everything in this profile is deleted from this device. This cannot be undone.',
  )
  await expect(deleteButton(page)).toBeDisabled()
  for (const part of ['testing', 'Test']) {
    await nameToConfirm(page).fill(part)
    await expect(deleteButton(page)).toBeDisabled()
    await page.keyboard.press('Enter')
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(namedButton(page, 'Testing')).toBeFocused()
  await expect(wallet(other, 'Card')).toBeVisible()

  await askToDelete(page, 'Testing')
  await nameToConfirm(page).fill('Testing')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await askToDelete(page, 'Testing')
  await page.keyboard.type('Testing')
  await expect(deleteButton(page)).toBeEnabled()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(namedButton(page, 'Testing')).toBeHidden()
  await expect(namedButton(page, 'Main')).toBeFocused()
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await expect(namedButton(other, 'Testing')).toBeHidden()
  expect(address(other)).toBe('/')
  await expect(wallet(bystander, 'Cash')).toBeVisible()
  expect(await marked(bystander)).toBe(true)
  const inOther = await kept(other)
  expect(inOther.open).toBeNull()
  expect(inOther.list!.profiles).toEqual([main])
  expect(await filesOf(page, testing!.file)).toEqual([])

  // A new start of the tab, which lost its focused row.
  await other.goto(`${app.url}/wallets`)
  await openMain(other)
  await expect(wallet(other, 'Cash')).toBeVisible()
  // Still gone after everything that the tabs had to do.
  expect(await filesOf(page, testing!.file)).toEqual([])
})

test('does not bring a deleted "Main" back from the file of the earlier data', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')
  await goBackToBeforeProfiles(page, app.url)
  await page.goto(`${app.url}/wallets`)
  await openMain(page)
  await expect(wallet(page, 'Cash')).toBeVisible()

  const other = await context.newPage()
  await other.goto(app.url)
  await askToDelete(other, 'Main')
  await other.keyboard.type('Main')
  await other.keyboard.press('Enter')

  await expect(heading(other, 'New profile')).toBeVisible()
  await expect(other.getByLabel('Name')).toBeFocused()
  await expect(other.getByLabel('Name')).toHaveValue('Main')
  await expect(other.getByRole('button', { name: 'Cancel' })).toBeHidden()
  await expect(heading(page, 'New profile')).toBeVisible()
  expect(await filesOf(other, 'money-tale.db')).toEqual([])

  await other.reload()
  await page.reload()
  await expect(heading(other, 'New profile')).toBeVisible()
  await expect(heading(page, 'New profile')).toBeVisible()
  const after = await kept(other)
  expect(after.list).toEqual({ profiles: [] })
  expect(await filesOf(other, 'money-tale.db')).toEqual([])
})

function runAsEarlierTab() {
  // It reloads on any message about a restore. It hears no exit and holds no lock.
  new BroadcastChannel('money-tale-restore').addEventListener('message', () => location.reload())
  // It goes on writing the file, as the next write of an idle tab in WebKit makes a removed one again.
  setInterval(() => {
    void navigator.storage
      .getDirectory()
      .then((root) => root.getFileHandle('money-tale.db', { create: true }))
      .then((file) => file.createWritable({ keepExistingData: true }))
      .then((writable) => writable.close())
      .catch(() => {})
  }, 20)
}

test('reloads a tab from before profiles when "Main" is deleted, so its file stays gone', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')
  await goBackToBeforeProfiles(page, app.url)
  // Stands in for that tab, on a page of the same site that does not hold the database.
  const earlier = await context.newPage()
  await earlier.goto(`${app.url}/icons/app-icon-rounded-192.png`)
  await mark(earlier)
  await earlier.evaluate(runAsEarlierTab)

  await page.goto(app.url)
  await askToDelete(page, 'Main')
  await page.keyboard.type('Main')
  await page.keyboard.press('Enter')

  await expect(heading(page, 'New profile')).toBeVisible()
  // It has gone by loading again, so nothing writes any more.
  await expect.poll(() => marked(earlier)).toBe(false)
  // Chrome keeps the swap file of a write that the reload cut off.
  const files = await filesOf(page, 'money-tale.db')
  expect(files.filter((name) => !name.endsWith('.crswap'))).toEqual([])
})

/** A tab that does not hear the other tabs, as one that the browser has frozen. */
async function deafToExit(page: Page) {
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const { addEventListener } = BroadcastChannel.prototype
    BroadcastChannel.prototype.addEventListener = function (
      this: BroadcastChannel,
      ...args: Parameters<typeof addEventListener>
    ) {
      if (this.name !== 'money-tale-exit') {
        addEventListener.apply(this, args)
      }
    }
  })
}

const waitsForProfile = (page: Page) =>
  page.evaluate(async () => {
    const { pending } = await navigator.locks.query()
    return pending!.some(({ mode }) => mode === 'shared')
  })

test('keeps a profile that a tab does not let go of, and deletes it once that tab is gone', async ({
  page,
  context,
  app,
}) => {
  // The delete waits for the stuck tab before it gives up.
  test.slow()
  await page.goto(app.url)
  await continueWithTmt(page)
  await addWallet(page, 'Cash')

  const stuck = await context.newPage()
  await deafToExit(stuck)
  await stuck.goto(`${app.url}/wallets`)
  await openMain(stuck)
  await expect(wallet(stuck, 'Cash')).toBeVisible()

  await exitMain(page)
  const { list } = await kept(page)
  const { file } = list!.profiles[0]!
  await askToDelete(page, 'Main')
  await page.keyboard.type('Main')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Deleting…' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('alert')).toHaveText(
    '“Main” was not fully deleted. It may still be open in another tab. Close that tab and try again.',
    { timeout: 20_000 },
  )
  const stillKept = await kept(page)
  expect(stillKept.list!.profiles).toMatchObject([{ name: 'Main', file }])
  expect(await filesOf(page, file)).toContain(file)
  // The tab that did not let go goes on working on its data.
  await stuck.bringToFront()
  await expect(wallet(stuck, 'Cash')).toBeVisible()
  await addWallet(stuck, 'Card')
  await page.bringToFront()

  // A tab that opens the profile while the delete waits does not get to make its file again.
  await nameToConfirm(page).press('Enter')
  await expect(page.getByRole('button', { name: 'Deleting…' })).toBeDisabled()
  const late = await context.newPage()
  await late.goto(app.url)
  await expect(namedButton(late, 'Main')).toBeFocused()
  await reloadByEnter(late)
  await expect.poll(() => waitsForProfile(late)).toBe(true)
  await stuck.close()

  await expect(heading(page, 'New profile')).toBeVisible()
  await expect(heading(late, 'New profile')).toBeVisible()
  expect(await filesOf(late, file)).toEqual([])
})

test('deletes a profile with a password without asking for it, also while a tab has it open', async ({
  page,
  context,
  app,
}) => {
  await page.goto(app.url)
  await createProtected(page, 'sesame')
  await addWallet(page, 'Cash')
  await exitMain(page)

  const other = await context.newPage()
  await other.goto(`${app.url}/wallets`)
  await openWithPassword(other)
  await expect(wallet(other, 'Cash')).toBeVisible()

  const { list } = await kept(page)
  const { file } = list!.profiles[0]!
  expect(await filesOf(page, file)).toContain(file)

  // With the password asked for in the row, which the menu closes.
  await page.bringToFront()
  await lockedRow(page, 'Main').focus()
  await page.keyboard.press('Enter')
  await expect(passwordField(page)).toBeFocused()
  await askToDelete(page, 'Main', lockedRow(page, 'Main'))
  await expect(passwordField(page)).toBeHidden()
  await page.keyboard.type('Main')
  await page.keyboard.press('Enter')

  await expect(heading(page, 'New profile')).toBeVisible()
  await expect(heading(other, 'New profile')).toBeVisible()
  expect(address(other)).toBe('/')
  // The tab's key is gone with it.
  expect(await kept(other)).toMatchObject({ open: null })
  expect(await filesOf(page, file)).toEqual([])
})

/** From the profile choice, a profile whose password is "sesame". */
async function openByClick(page: Page, name: string) {
  await lockedRow(page, name).click()
  await expect(passwordField(page)).toBeFocused()
  await page.keyboard.type('sesame')
  await reloadByEnter(page)
}

test('runs the whole life of a profile with no connection', async ({
  page,
  context,
  app,
}, info) => {
  // Every step of a profile in one go, with six keys made from its password.
  test.slow()
  await page.goto(app.url)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await app.stop()
  await expect(fetch(app.url)).rejects.toThrow()
  await page.goto(app.url)

  await page.getByLabel('Name').fill('Real')
  await passwordField(page).fill('sesame')
  await page.getByLabel('Password again').fill('sesame')
  await reloadByEnter(page)
  await page.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(heading(page, 'Wallets')).toBeVisible()
  await addWalletAndNote(page, 'Cash', 'entered offline')
  await page.reload()
  await expect(page.getByText('entered offline').first()).toBeVisible()

  const other = await context.newPage()
  await other.goto(app.url)
  await openByClick(other, 'Real')
  await expect(other.getByText('entered offline').first()).toBeVisible()
  await page.getByRole('button', { name: 'Exit Real', exact: true }).click()
  await expect(lockedRow(page, 'Real')).toBeFocused()
  await expect(heading(other, 'Choose a profile')).toBeVisible()

  await page.reload()
  await openByClick(page, 'Real')
  await expect(page.getByText('entered offline').first()).toBeVisible()
  await page.getByRole('button', { name: 'Exit Real', exact: true }).click()

  await page.getByRole('button', { name: 'Actions for Real' }).click()
  await page.getByRole('menuitem', { name: 'Rename' }).click()
  const field = page.getByRole('textbox', { name: 'Name' })
  await expect(field).toBeFocused()
  await field.fill('Home')
  await field.press('Enter')
  await openByClick(page, 'Home')
  await expect(page.getByRole('button', { name: 'Exit Home', exact: true })).toBeVisible()
  await expect(page.getByText('entered offline').first()).toBeVisible()

  const backup = await download(page, info, () => command(page, 'Back up now'))
  expect(read(backup)).toEqual({ format: 'money-tale-protected-backup', shows: [] })
  await prefix(page, 'w')
  await expect(wallet(page, 'Cash')).toBeVisible()
  await addWallet(page, 'Later wallet')

  await other.goto(`${app.url}/wallets`)
  await createTesting(other)
  await other.getByRole('button', { name: 'Continue with TMT' }).click()
  await expect(other.getByText('No wallets yet')).toBeVisible()
  await mark(other)

  await page.goto(`${app.url}/settings`)
  await expect(heading(page, 'Settings')).toBeVisible()
  await choose(page, backup.path, () => command(page, 'Restore a backup'))
  await expect(backupPassword(page)).toBeFocused()
  await page.keyboard.type('sesame')
  await page.keyboard.press('Enter')
  const summary = restoreDialog(page, 'Restore this backup?')
  await download(page, info, () => summary.getByRole('button', { name: 'Restore' }).click())
  await expect(page.getByText('Backup restored.')).toBeVisible()
  await prefix(page, 'w')
  await expect(wallet(page, 'Cash')).toBeVisible()
  await expect(wallet(page, 'Later wallet')).toBeHidden()

  // Neither the restore nor the exit reached the tab of the other profile.
  await page.getByRole('button', { name: 'Exit Home', exact: true }).click()
  await expect(lockedRow(page, 'Home')).toBeVisible()
  await expect(other.getByText('No wallets yet')).toBeVisible()
  expect(await marked(other)).toBe(true)

  await askToDelete(page, 'Testing')
  await page.keyboard.type('Testing')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(namedButton(page, 'Testing')).toBeHidden()
  await expect(heading(other, 'Choose a profile')).toBeVisible()
  await openByClick(page, 'Home')
  await expect(page.getByText('entered offline').first()).toBeVisible()
})
