import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { profileOfTab } from '../utils/open-profile'
import { ProfilesPage } from './profiles-page'

// The browser's storage of files is not there under test.
const hasDatabaseFile = vi.hoisted(() => vi.fn<(file: string) => Promise<boolean>>())
vi.mock('@/db/profile-files', () => ({ hasDatabaseFile }))
const reload = vi.fn<() => void>()

const storedList = () => JSON.parse(localStorage.getItem('profiles') ?? 'null') as unknown
const tabProfile = () => JSON.parse(sessionStorage.getItem('profile') ?? 'null') as unknown
const store = (list: object) => localStorage.setItem('profiles', JSON.stringify(list))
const main = { id: 'main', name: 'Main', file: 'money-tale.db' }
const real = { id: 'abc', name: 'Real', file: 'abc.db' }

/** Renders the page, and waits until it has looked for earlier data. */
async function renderPage() {
  render(<ProfilesPage />)
  await screen.findByRole('heading')
}
const button = (name: string) => screen.getByRole('button', { name })
const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' })

const renameItem = () => screen.findByRole('menuitem', { name: 'Rename' })
const itemIsFocused = async () => {
  const item = await renameItem()
  await vi.waitFor(() => expect(item.matches(':focus')).toBe(true))
}

/** Opens the menu of "Real" by keyboard, and takes Rename with Enter. */
async function renameReal() {
  store({ profiles: [main, real], lastOpened: 'abc' })
  const user = userEvent.setup()
  await renderPage()
  await user.tab()
  expect(button('Actions for Real').matches(':focus')).toBe(true)
  await user.keyboard('{Enter}')
  await itemIsFocused()
  await user.keyboard('{Enter}')
  await vi.waitFor(() => expect(nameField().matches(':focus')).toBe(true))
  return user
}

/** Opens the new profile screen from a list that has "Main". */
async function openNewProfile() {
  store({ profiles: [main], lastOpened: 'main' })
  const user = userEvent.setup()
  await renderPage()
  await user.click(button('New profile'))
  return user
}

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  hasDatabaseFile.mockReset().mockResolvedValue(false)
  reload.mockReset()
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

  it('creates a profile in a file of its own and reloads into it', async () => {
    const user = userEvent.setup()
    await renderPage()

    await user.keyboard('  Real money {Enter}')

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
    await user.tab()
    await user.keyboard('{Enter}')
    await itemIsFocused()

    await user.keyboard('{ArrowUp}{ArrowDown}{Escape}')

    await vi.waitFor(() => expect(button('Actions for Real').matches(':focus')).toBe(true))
    await user.keyboard('{Enter}')
    await itemIsFocused()
    await user.keyboard('{Enter}')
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

  it('refuses the name of a profile there is', async () => {
    const user = await openNewProfile()

    await user.keyboard('main {Enter}')

    expect(await screen.findByText('There is already a profile with this name')).toBeTruthy()
    expect(storedList()).toEqual({ profiles: [main], lastOpened: 'main' })
    expect(reload).not.toHaveBeenCalled()
  })

  it('adds the profile and reloads into it', async () => {
    const user = await openNewProfile()

    await user.keyboard('Testing{Enter}')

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
