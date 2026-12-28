import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'
import { profileOfTab } from '../utils/open-profile'
import { ProfilesPage } from './profiles-page'

// The browser's storage of files is not there under test.
const hasDatabaseFile = vi.hoisted(() => vi.fn<(file: string) => Promise<boolean>>())
const removeDatabaseFiles = vi.hoisted(() => vi.fn<(file: string) => Promise<void>>())
vi.mock('@/db/profile-files', () => ({ hasDatabaseFile, removeDatabaseFiles }))
// Web Locks are not there either: a tab holds the profile only when a test says so.
const whileNoTabHolds = vi.hoisted(() =>
  vi.fn<(id: string, work: () => Promise<void>) => Promise<void>>(),
)
vi.mock('../utils/profile-lock', () => ({ whileNoTabHolds }))
// Stretching a real password is tested beside its code. Here "sesame" is the right one.
const keyIfRight = vi.hoisted(() => vi.fn<(password: string) => Promise<string | undefined>>())
vi.mock('@/shared/password/password-key', () => ({
  keyIfRight,
  lockWithPassword: (password: string) =>
    Promise.resolve({
      key: `key of ${password}`,
      lock: { version: 1, salt: 'its salt', check: 'its check' },
    }),
}))
const reload = vi.fn<() => void>()
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))

const storedList = () => JSON.parse(localStorage.getItem('profiles') ?? 'null') as unknown
const tabProfile = () => JSON.parse(sessionStorage.getItem('profile') ?? 'null') as unknown
const store = (list: object) => localStorage.setItem('profiles', JSON.stringify(list))
const main = { id: 'main', name: 'Main', file: 'money-tale.db' }
const real = { id: 'abc', name: 'Real', file: 'abc.db' }
const lock = { version: 1, salt: 'its salt', check: 'its check' }
const locked = { id: 'locked', name: 'Locked', file: 'locked.db', password: lock }

async function renderPage() {
  render(<ProfilesPage />)
  await screen.findByRole('heading')
}
const prefix = '{Control>}b{/Control}'
const button = (name: string) => screen.getByRole('button', { name })
const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' })

const renameItem = () => screen.findByRole('menuitem', { name: 'Rename' })
async function renameReal() {
  store({ profiles: [main, real], lastOpened: 'abc' })
  const user = userEvent.setup()
  await renderPage()
  await user.keyboard(prefix + 'e')
  await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
  return user
}

const noPassword = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'No password' })

async function openNewProfile() {
  store({ profiles: [main], lastOpened: 'main' })
  const user = userEvent.setup()
  await renderPage()
  await user.click(button('New profile'))
  return user
}

beforeEach(() => {
  useCommandStore.setState({ groups: new Map(), armed: false, paletteOpen: false })
  build.isDesktopApp = false
  localStorage.clear()
  sessionStorage.clear()
  hasDatabaseFile.mockReset().mockResolvedValue(false)
  keyIfRight
    .mockReset()
    .mockImplementation((password) =>
      Promise.resolve(password === 'sesame' ? 'the key' : undefined),
    )
  reload.mockReset()
  removeDatabaseFiles.mockReset().mockResolvedValue()
  whileNoTabHolds.mockReset().mockImplementation((_id, work) => work())
  vi.spyOn(location, 'reload').mockImplementation(reload)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ProfilesPage with no profile on the device', () => {
  it('asks for a first profile, "Main" filled in and selected, and writes nothing', async () => {
    await renderPage()

    expect(screen.getByRole('heading', { name: 'New profile' })).toBeTruthy()
    expect(nameField().value).toBe('Main')
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
    expect([nameField().selectionStart, nameField().selectionEnd]).toEqual([0, 4])
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    expect(storedList()).toBeNull()
    expect(tabProfile()).toBeNull()
  })

  it.each(['{Delete}', ' '.repeat(3)])('creates nothing from "%s" typed', async (typed) => {
    const user = userEvent.setup()
    await renderPage()

    await user.keyboard(typed + '{Enter}')

    expect(await screen.findByText('Give the profile a name')).toBeTruthy()
    expect(storedList()).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  })

  it('asks for a password too, and creates nothing without one', async () => {
    const user = userEvent.setup()
    await renderPage()
    expect(passwordField()).toBeTruthy()

    await user.keyboard('{Enter}')

    expect(await screen.findByText('Type a password, or tick “No password”')).toBeTruthy()
    await vi.waitFor(() => expect(passwordField()!.matches(':focus')).toBe(true))
    expect(storedList()).toBeNull()
  })

  it('stays on Escape, with what was typed', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.keyboard('Real{Escape}')

    expect(nameField().value).toBe('Real')
  })

  it('creates a profile in a file of its own and reloads into it', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.keyboard('  Real money ')
    await user.click(noPassword())
    await user.click(button('Create'))

    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
    const list = storedList() as { profiles: { id: string }[] }
    const { id } = list.profiles[0]!
    expect(list).toEqual({
      profiles: [{ id, name: 'Real money', file: `${id}.db` }],
      lastOpened: id,
    })
    expect(tabProfile()).toEqual({ id, file: `${id}.db` })
  })

  it('does not look for earlier data after the last profile was deleted', async () => {
    hasDatabaseFile.mockResolvedValue(true)
    store({ profiles: [] })
    await renderPage()

    expect(screen.getByRole('heading', { name: 'New profile' })).toBeTruthy()
    expect(hasDatabaseFile).not.toHaveBeenCalled()
    expect(storedList()).toEqual({ profiles: [] })
  })

  it('says the data could not be opened when the storage cannot be looked into', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    hasDatabaseFile.mockRejectedValue(new Error('storage is blocked'))
    await renderPage()

    expect(screen.getByRole('alert').textContent).toContain('Your data could not be opened')
    expect(screen.getByRole('alert').textContent).toContain('storage is blocked')
    expect(storedList()).toBeNull()
  })
})

describe('ProfilesPage with profiles on the device', () => {
  it('shows data from before profiles as "Main", with the focus on it', async () => {
    hasDatabaseFile.mockImplementation((file) => Promise.resolve(file === 'money-tale.db'))
    const user = userEvent.setup()
    await renderPage()

    expect(screen.getByRole('heading', { name: 'Choose a profile' })).toBeTruthy()
    expect(button('Main').matches(':focus')).toBe(true)
    expect(storedList()).toEqual({ profiles: [main] })

    await user.keyboard('{Enter}')

    expect(reload).toHaveBeenCalledOnce()
    expect(tabProfile()).toEqual({ id: 'main', file: 'money-tale.db' })
  })

  it('has the focus on the profile opened last, and moves it with the arrows', async () => {
    store({ profiles: [main, real], lastOpened: 'abc' })
    const user = userEvent.setup()
    await renderPage()
    expect(button('Real').matches(':focus')).toBe(true)

    await user.keyboard('{ArrowDown}')
    expect(button('Real').matches(':focus')).toBe(true)
    await user.keyboard('{ArrowUp}')
    expect(button('Main').matches(':focus')).toBe(true)
    await user.keyboard('{ArrowDown}{ArrowUp}{Enter}')

    expect(tabProfile()).toEqual({ id: 'main', file: 'money-tale.db' })
    expect(storedList()).toEqual({ profiles: [main, real], lastOpened: 'main' })
  })

  it('shows the list once another tab has made a profile', async () => {
    await renderPage()

    store({ profiles: [real] })
    act(() => {
      globalThis.dispatchEvent(new StorageEvent('storage', { key: 'profiles' }))
    })

    expect(button('Real')).toBeTruthy()
  })
})

describe('ProfilesPage renaming a profile', () => {
  it('turns the name into a field with the name selected', async () => {
    await renameReal()

    expect(nameField().value).toBe('Real')
    expect([nameField().selectionStart, nameField().selectionEnd]).toEqual([0, 4])
    expect(screen.queryByRole('button', { name: 'Real' })).toBeNull()
  })

  it('saves on Enter, keeps the file, and puts the focus back on the row', async () => {
    const user = await renameReal()

    await user.keyboard(' Money {Enter}')

    await vi.waitFor(() => expect(button('Money').matches(':focus')).toBe(true))
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(storedList()).toEqual({
      profiles: [main, { ...real, name: 'Money' }],
      lastOpened: 'abc',
    })
    expect(reload).not.toHaveBeenCalled()
    expect(tabProfile()).toBeNull()
  })

  it('leaves the name as it was on Escape, and puts the focus back on the row', async () => {
    const user = await renameReal()

    await user.keyboard('Money{Escape}')

    expect(button('Real').matches(':focus')).toBe(true)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(storedList()).toEqual({ profiles: [main, real], lastOpened: 'abc' })
  })

  it.each([
    ['{Delete}{Enter}', 'Give the profile a name'],
    ['main {Enter}', 'There is already a profile with this name'],
  ])('keeps the field and says why after "%s"', async (typed, message) => {
    const user = await renameReal()

    await user.keyboard(typed)

    expect(await screen.findByText(message)).toBeTruthy()
    expect(nameField()).toBeTruthy()
    expect(storedList()).toEqual({ profiles: [main, real], lastOpened: 'abc' })
  })

  it('takes its own name with other capitals', async () => {
    const user = await renameReal()

    await user.keyboard('REAL{Enter}')

    await vi.waitFor(() => expect(button('REAL')).toBeTruthy())
    expect(storedList()).toEqual({
      profiles: [main, { ...real, name: 'REAL' }],
      lastOpened: 'abc',
    })
  })

  it('moves through and opens no row from the menu or the field', async () => {
    store({ profiles: [main, real], lastOpened: 'abc' })
    const user = userEvent.setup()
    await renderPage()
    await user.click(button('Actions for Real'))
    await renameItem()

    await user.keyboard('{ArrowUp}{ArrowDown}{Escape}')
    await focused('Real')

    await user.click(button('Actions for Real'))
    await user.click(await renameItem())
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
    await user.keyboard('{ArrowUp}{ArrowDown}')

    expect(nameField().matches(':focus')).toBe(true)
    expect(reload).not.toHaveBeenCalled()
    expect(tabProfile()).toBeNull()
  })
})

describe('ProfilesPage adding another profile', () => {
  it('asks for a name in an empty field, and "Cancel" goes back to the list', async () => {
    const user = await openNewProfile()

    expect(screen.getByRole('heading', { name: 'New profile' })).toBeTruthy()
    expect(nameField().value).toBe('')
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))

    await user.click(button('Cancel'))

    expect(screen.getByRole('heading', { name: 'Choose a profile' })).toBeTruthy()
    expect(button('Main').matches(':focus')).toBe(true)
    expect(storedList()).toEqual({ profiles: [main], lastOpened: 'main' })
    expect(reload).not.toHaveBeenCalled()
  })

  it('goes back to the list on Escape, also after a click on an empty spot', async () => {
    const user = await openNewProfile()
    await user.keyboard('Tes')
    await user.click(screen.getByRole('heading', { name: 'New profile' }))

    await user.keyboard('{Escape}')

    expect(screen.getByRole('heading', { name: 'Choose a profile' })).toBeTruthy()
    expect(button('Main').matches(':focus')).toBe(true)
    expect(storedList()).toEqual({ profiles: [main], lastOpened: 'main' })
  })

  it('refuses the name of a profile there is', async () => {
    const user = await openNewProfile()

    await user.keyboard('main {Enter}')

    expect(await screen.findByText('There is already a profile with this name')).toBeTruthy()
    expect(storedList()).toEqual({ profiles: [main], lastOpened: 'main' })
    expect(reload).not.toHaveBeenCalled()
  })

  it('adds the profile and reloads into it', async () => {
    const user = await openNewProfile()

    await user.keyboard('Testing')
    await user.click(noPassword())
    await user.click(button('Create'))

    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
    const list = storedList() as { profiles: { id: string }[] }
    const { id } = list.profiles[1]!
    expect(list).toEqual({
      profiles: [main, { id, name: 'Testing', file: `${id}.db` }],
      lastOpened: id,
    })
    expect(tabProfile()).toEqual({ id, file: `${id}.db` })
  })
})

const testing = { id: 'xyz', name: 'Testing', file: 'xyz.db' }

// The focus starts on the first row.
async function askToDelete(name: string) {
  const user = userEvent.setup()
  await renderPage()
  await user.click(button(`Actions for ${name}`))
  await user.click(await screen.findByRole('menuitem', { name: 'Delete…' }))
  await screen.findByRole('dialog', { name: `Delete “${name}”?` })
  return user
}
const confirmField = () => screen.getByRole<HTMLInputElement>('textbox', { name: /to confirm/ })
const deleteButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Delete' })
const focused = (name: string) =>
  vi.waitFor(() => expect(button(name).matches(':focus')).toBe(true))

describe('ProfilesPage deleting a profile', () => {
  beforeEach(() => store({ profiles: [main, real, testing], lastOpened: 'main' }))

  it('says in the desktop app that the automatic backups stay in their folder', async () => {
    build.isDesktopApp = true
    await askToDelete('Real')

    expect(screen.getByRole('dialog').textContent).toContain(
      'Everything in this profile is deleted from this device. This cannot be undone. Its automatic backups stay in their folder.',
    )
  })

  it('asks for the name, and deletes nothing until it reads exactly that', async () => {
    const user = await askToDelete('Real')
    expect(screen.getByRole('dialog').textContent).toContain(
      'Everything in this profile is deleted from this device. This cannot be undone.',
    )
    expect(screen.getByRole('dialog').textContent).not.toContain('automatic backups')
    await vi.waitFor(() => expect(confirmField().matches(':focus')).toBe(true))
    expect(deleteButton().disabled).toBe(true)

    await user.keyboard('real{Enter}')
    expect(deleteButton().disabled).toBe(true)
    await user.clear(confirmField())
    await user.keyboard('Rea{Enter}')
    expect(deleteButton().disabled).toBe(true)
    await user.keyboard('l')
    expect(deleteButton().disabled).toBe(false)

    expect(removeDatabaseFiles).not.toHaveBeenCalled()
  })

  it.each(['{Escape}', 'Cancel'])('deletes nothing on %s', async (leave) => {
    const user = await askToDelete('Real')
    await user.keyboard('Real')

    await (leave === 'Cancel' ? user.click(button('Cancel')) : user.keyboard(leave))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await focused('Real')
    expect(removeDatabaseFiles).not.toHaveBeenCalled()
    expect(storedList()).toEqual({ profiles: [main, real, testing], lastOpened: 'main' })
  })

  it.each([
    ['Real', 'Testing', [main, testing]],
    ['Testing', 'Real', [main, real]],
  ])('removes "%s" and moves to "%s"', async (name, next, left) => {
    const user = await askToDelete(name)

    await user.keyboard(name + '{Enter}')

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByRole('button', { name })).toBeNull()
    await focused(next)
    expect(storedList()).toEqual({ profiles: left, lastOpened: 'main' })
  })

  it('shows the new profile screen after the last one, and looks for no earlier data', async () => {
    store({ profiles: [main], lastOpened: 'main' })
    hasDatabaseFile.mockResolvedValue(true)
    const user = await askToDelete('Main')

    await user.keyboard('Main{Enter}')

    // The file of "Main" is removed only after a pause, for the tabs from before profiles.
    const heading = await screen.findByRole('heading', { name: 'New profile' }, { timeout: 4000 })
    expect(heading).toBeTruthy()
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
    expect(nameField().value).toBe('Main')
    expect(storedList()).toEqual({ profiles: [] })
    expect(hasDatabaseFile).not.toHaveBeenCalled()
  })

  // The second comes after the file with the data has gone, so the message may not say that nothing
  // was deleted.
  it.each([
    ['a tab does not let go', () => whileNoTabHolds],
    ['a file stays held', () => removeDatabaseFiles],
  ])('keeps the row and says why when %s', async (_, failing) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    failing().mockRejectedValue(new DOMException('held', 'TimeoutError'))
    const user = await askToDelete('Real')

    await user.keyboard('Real{Enter}')

    const message = await screen.findByRole('alert')
    expect(message.textContent).toBe(
      '“Real” was not fully deleted. It may still be open in another tab. Close that tab and try again.',
    )
    // Stamped, as the tabs were told to exit it.
    const exited = { ...real, stamp: expect.any(String) as string }
    expect(storedList()).toEqual({ profiles: [main, exited, testing], lastOpened: 'main' })
    expect(deleteButton().disabled).toBe(false)
  })

  it('asks for no password of one that has it, and closes the field that was asking', async () => {
    store({ profiles: [main, locked], lastOpened: 'locked' })
    const user = userEvent.setup()
    await renderPage()
    await user.keyboard('{Enter}')
    expect(passwordField()).toBeTruthy()

    await user.click(button('Actions for Locked'))
    await user.click(await screen.findByRole('menuitem', { name: 'Delete…' }))
    await screen.findByRole('dialog', { name: 'Delete “Locked”?' })

    expect(passwordField()).toBeNull()
    await vi.waitFor(() => expect(confirmField().matches(':focus')).toBe(true))
    await user.keyboard('Locked{Enter}')

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(removeDatabaseFiles.mock.calls).toEqual([['locked.db']])
    expect(storedList()).toEqual({ profiles: [main], lastOpened: undefined })
    expect(keyIfRight).not.toHaveBeenCalled()
  })
})

async function start() {
  const user = userEvent.setup()
  await renderPage()
  return user
}
const heading = () => screen.getByRole('heading', { name: 'Choose a profile' })
const rows = () => screen.getAllByRole('listitem').map((item) => item.textContent)

describe('ProfilesPage by keyboard', () => {
  beforeEach(() => store({ profiles: [main, real, testing], lastOpened: 'main' }))

  it('goes round the profiles and "New profile" with Tab, both ways, past every "⋯"', async () => {
    const user = await start()

    for (const name of ['Real', 'Testing', 'New profile', 'Main']) {
      await user.tab()
      expect(button(name).matches(':focus')).toBe(true)
    }
    for (const name of ['New profile', 'Testing', 'Real', 'Main']) {
      await user.tab({ shift: true })
      expect(button(name).matches(':focus')).toBe(true)
    }
  })

  it('goes on from the same profile after a click on an empty spot', async () => {
    const user = await start()
    await user.keyboard('{ArrowDown}')

    await user.click(heading())
    expect(button('Real').matches(':focus')).toBe(true)

    await user.keyboard('{ArrowDown}{Enter}')
    expect(tabProfile()).toEqual({ id: 'xyz', file: 'xyz.db' })
  })

  it('goes from "New profile" to the last profile after a click on an empty spot', async () => {
    const user = await start()
    await user.keyboard('{ArrowDown}{Tab}{Tab}')
    expect(button('New profile').matches(':focus')).toBe(true)

    await user.click(heading())

    expect(button('Testing').matches(':focus')).toBe(true)
  })

  it('leaves the focus in an open field after a click on an empty spot', async () => {
    store({ profiles: [main, locked], lastOpened: 'locked' })
    const user = await start()

    await user.keyboard('{Enter}')
    await user.click(heading())
    expect(passwordField()!.matches(':focus')).toBe(true)

    await user.keyboard('{Escape}' + prefix + 'e')
    await user.click(heading())
    expect(nameField().matches(':focus')).toBe(true)
  })

  it('opens the new profile form with the prefix and n, also after Cmd+K', async () => {
    const user = await start()

    await user.keyboard('{Control>}k{/Control}' + prefix + 'n')

    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
    expect(screen.getByRole('heading', { name: 'New profile' })).toBeTruthy()
    expect(nameField().value).toBe('')
  })

  it('renames the last focused profile from "New profile"', async () => {
    const user = await start()
    await user.keyboard('{ArrowDown}{Tab}{Tab}' + prefix + 'e')

    await vi.waitFor(() => expect(nameField().value).toBe('Testing'))
  })

  it('asks to delete the focused profile with the prefix and x', async () => {
    const user = await start()
    await user.keyboard('{ArrowDown}' + prefix + 'x')
    await screen.findByRole('dialog', { name: 'Delete “Real”?' })
    await vi.waitFor(() => expect(confirmField().matches(':focus')).toBe(true))

    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await focused('Real')

    await user.keyboard(prefix + 'x')
    await vi.waitFor(() => expect(confirmField().matches(':focus')).toBe(true))
    await user.keyboard('Real{Enter}')
    await focused('Testing')
  })

  it('has no prefix keys while the delete dialog is open, and has them again after it', async () => {
    const user = await askToDelete('Real')
    await vi.waitFor(() => expect(confirmField().matches(':focus')).toBe(true))

    await user.keyboard(prefix + 'n')
    expect(screen.getByRole('dialog', { name: 'Delete “Real”?' })).toBeTruthy()

    await user.keyboard('{Escape}')
    await focused('Real')
    await user.keyboard(prefix + 'n')
    expect(screen.getByRole('heading', { name: 'New profile' })).toBeTruthy()
  })

  it('has no prefix keys while a menu is open', async () => {
    const user = await start()
    await user.click(button('Actions for Real'))
    await renameItem()

    await user.keyboard(prefix + 'n')

    expect(screen.queryByRole('heading', { name: 'New profile' })).toBeNull()
  })

  it('leaves Tab to an open menu', async () => {
    const user = await start()
    await user.click(button('Actions for Testing'))
    await renameItem()

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Tab' })

    const first = screen.getByRole('button', { name: 'Main', hidden: true })
    expect(first.matches(':focus')).toBe(false)
  })

  // WebKit gives a clicked button no focus, as a bare click event here.
  it('has the focus in the password field of a profile clicked during a rename', async () => {
    store({ profiles: [locked, main], lastOpened: 'main' })
    const user = await start()
    await user.keyboard(prefix + 'e')
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))

    fireEvent.click(lockedRow())

    expect(passwordField()!.matches(':focus')).toBe(true)
  })

  it('goes to a profile from an empty spot after another tab deleted the one being renamed', async () => {
    const user = await start()
    await user.keyboard(prefix + 'e')
    store({ profiles: [real, testing] })
    act(() => {
      globalThis.dispatchEvent(new StorageEvent('storage', { key: 'profiles' }))
    })

    await user.click(heading())

    expect(button('Real').matches(':focus')).toBe(true)
  })

  it('is no longer armed after a click opened the new profile form', async () => {
    const user = await start()
    await user.keyboard(prefix)
    await user.click(button('New profile'))
    await user.keyboard('{Escape}x')

    expect(heading()).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows its keys while armed, those of a profile on the focused one', async () => {
    const user = await start()
    expect(rows()).toEqual(['Main', 'Real', 'Testing'])

    await user.keyboard('{ArrowDown}' + prefix)

    expect(rows()).toEqual(['Main', 'RealEX', 'Testing'])
    expect(button('New profile').textContent).toBe('New profileN')
  })
})

const passwordField = () => screen.queryByLabelText<HTMLInputElement>('Password')
const lockedRow = () => button('Locked Has a password')

/** The choice with the password of "Locked" asked, which was opened last. */
async function askPassword() {
  store({ profiles: [main, locked], lastOpened: 'locked' })
  const user = userEvent.setup()
  await renderPage()
  await user.keyboard('{Enter}')
  return user
}

describe('ProfilesPage with a profile that has a password', () => {
  it('asks for it in the row, with the focus in the field, and opens nothing yet', async () => {
    await askPassword()

    await vi.waitFor(() => expect(passwordField()?.matches(':focus')).toBe(true))
    expect(passwordField()!.type).toBe('password')
    expect(tabProfile()).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  })

  it('closes the field on Escape, with the focus back on the row', async () => {
    const user = await askPassword()

    await user.keyboard('ses{Escape}')

    expect(passwordField()).toBeNull()
    expect(lockedRow().matches(':focus')).toBe(true)
  })

  it('goes back into the open field from the row', async () => {
    const user = await askPassword()

    await user.keyboard('{Shift>}{Tab}{/Shift}{Enter}')

    expect(passwordField()?.matches(':focus')).toBe(true)
  })

  it('keeps it protected under the new name it is given while its password is asked', async () => {
    const user = await askPassword()

    await user.click(button('Actions for Locked'))
    await user.click(await screen.findByRole('menuitem', { name: 'Rename' }))

    expect(passwordField()).toBeNull()
    await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
    await user.keyboard('Home{Enter}')
    expect(storedList()).toEqual({
      profiles: [main, { ...locked, name: 'Home' }],
      lastOpened: 'locked',
    })
    expect(button('Home Has a password')).toBeTruthy()
    expect(tabProfile()).toBeNull()
  })

  it('asks for no password of a profile without one, also while it asks for another', async () => {
    const user = await askPassword()

    await user.click(button('Main'))

    expect(reload).toHaveBeenCalledOnce()
    expect(tabProfile()).toEqual({ id: 'main', file: 'money-tale.db' })
  })

  it('refuses a wrong password, with the field focused and its text selected', async () => {
    const user = await askPassword()

    await user.keyboard('open{Enter}')

    expect(await screen.findByText('Wrong password. Nothing was opened.')).toBeTruthy()
    const field = passwordField()!
    expect(field.matches(':focus')).toBe(true)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4])
    expect(tabProfile()).toBeNull()
    expect(storedList()).toEqual({ profiles: [main, locked], lastOpened: 'locked' })
    expect(reload).not.toHaveBeenCalled()

    // What is typed next replaces it, and the message goes.
    await user.keyboard('sesame')
    expect(field.value).toBe('sesame')
    expect(screen.queryByText('Wrong password. Nothing was opened.')).toBeNull()
  })

  it('opens with the right password, and the tab keeps the key', async () => {
    const user = await askPassword()

    await user.keyboard('sesame{Enter}')

    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
    expect(tabProfile()).toEqual({
      id: 'locked',
      file: 'locked.db',
      encryption: { key: 'the key', salt: 'its salt' },
    })
    expect(localStorage.getItem('profiles')).not.toContain('the key')
    expect(localStorage.getItem('profiles')).not.toContain('sesame')
  })
})

async function nameTesting() {
  const user = await openNewProfile()
  await user.keyboard('Testing')
  return user
}

const warning = () => screen.queryByText('A forgotten password loses the data.')

describe('ProfilesPage adding a profile with a password', () => {
  it('shows the fields and the warning until "No password" is ticked', async () => {
    const user = await openNewProfile()
    expect(noPassword().checked).toBe(false)
    expect(passwordField()!.type).toBe('password')
    expect(screen.getByLabelText<HTMLInputElement>('Password again').type).toBe('password')
    expect(warning()).toBeTruthy()

    await user.click(noPassword())

    expect(passwordField()).toBeNull()
    expect(screen.queryByLabelText('Password again')).toBeNull()
    expect(warning()).toBeNull()
  })

  // WebKit gives a clicked checkbox no focus, as a bare click event here.
  it('goes back on Escape after "No password" was clicked', async () => {
    const user = await openNewProfile()
    act(() => nameField().blur())

    fireEvent.click(noPassword())
    await user.keyboard('{Escape}')

    expect(screen.getByRole('heading', { name: 'Choose a profile' })).toBeTruthy()
  })

  it.each([
    ['{Enter}', 'Type a password, or tick “No password”'],
    ['a{Tab}b{Enter}', 'The passwords differ'],
  ])('creates nothing from "%s"', async (typed, message) => {
    const user = await nameTesting()

    await user.click(passwordField()!)
    await user.keyboard(typed)

    expect(await screen.findByText(message)).toBeTruthy()
    expect(storedList()).toEqual({ profiles: [main], lastOpened: 'main' })
    expect(reload).not.toHaveBeenCalled()
  })

  it('creates one profile, however often Enter is pressed, and opens it with its key', async () => {
    const user = await nameTesting()

    await user.click(passwordField()!)
    await user.keyboard('a{Tab}a{Enter}{Enter}')

    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
    const list = storedList() as { profiles: { id: string }[] }
    const { id } = list.profiles[1]!
    expect(list.profiles).toEqual([main, { id, name: 'Testing', file: `${id}.db`, password: lock }])
    const encryption = { key: 'key of a', salt: 'its salt' }
    expect(tabProfile()).toEqual({ id, file: `${id}.db`, encryption })
  })

  it('takes no password that was typed before the box was ticked', async () => {
    const user = await nameTesting()
    await user.click(passwordField()!)
    await user.keyboard('a')

    await user.click(noPassword())
    await user.click(button('Create'))

    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce())
    const list = storedList() as { profiles: { id: string }[] }
    const { id } = list.profiles[1]!
    expect(list.profiles[1]).toEqual({ id, name: 'Testing', file: `${id}.db` })
    expect(tabProfile()).toEqual({ id, file: `${id}.db` })
  })
})

describe('profileOfTab', () => {
  it('is the profile the tab has open', () => {
    store({ profiles: [main, real] })
    sessionStorage.setItem('profile', JSON.stringify({ id: 'abc', file: 'abc.db' }))
    expect(profileOfTab()).toEqual(real)
  })

  it('is none for a new tab, or for a profile that is no longer in the list', () => {
    store({ profiles: [main] })
    expect(profileOfTab()).toBeUndefined()
    sessionStorage.setItem('profile', JSON.stringify({ id: 'abc', file: 'abc.db' }))
    expect(profileOfTab()).toBeUndefined()
  })
})
