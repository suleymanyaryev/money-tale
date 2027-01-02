import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { useCommandStore, type Command } from '@/shared/commands/commands'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { isLeavingPage, setLeavingPage } from '@/shared/ui/leaving-page'
import { useUndoStore } from '@/shared/undo/undo-store'
import { AppShell } from './app-shell'

// The shell mounts every feature's commands, which read the database.
// Stands for the dialog, at the moment it has restored a file.
vi.mock('@/features/backup', () => ({
  useBackupCommands: () => {},
  AutomaticBackupFailure: () => <p>The failed automatic backup</p>,
  DueBackupReminder: () => <p>The reminder</p>,
  RestoreBackup: ({ onRestored }: { onRestored: () => void }) => (
    <button type="button" onClick={onRestored}>
      Restored
    </button>
  ),
}))
vi.mock('@/features/categories', () => ({ useCategoriesCommands: () => {} }))
vi.mock('@/features/currencies', () => ({ useCurrenciesCommands: () => {} }))
vi.mock('@/features/debts', () => ({ useDebtsCommands: () => {} }))
vi.mock('@/features/items', () => ({ useItemsCommands: () => {} }))
vi.mock('@/features/reports', () => ({ useReportsCommands: () => {} }))
vi.mock('@/features/lists', () => ({ useListsCommands: () => {} }))
const forgetEntered = vi.hoisted(() => vi.fn<() => void>())
const dropScans = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/features/transactions', () => ({
  useTransactionsCommands: () => {},
  useAskBeforeLeaving: () => {},
  forgetEntered,
  dropScans,
}))
vi.mock('@/features/wallets', () => ({ useWalletsCommands: () => {} }))
const exitProfile = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/features/profiles/utils/exit-profile', () => ({ exitProfile, tellTabsToExit: () => {} }))
vi.mock('@/features/profiles/hooks/use-profile-name', () => ({ useProfileName: () => 'Real' }))
vi.mock('@/features/pwa', () => ({
  UpdatePrompt: () => <p>The update prompt</p>,
  DesktopUpdateMessage: () => <p>The message of a newer desktop app</p>,
  usePwaCommands: () => {},
}))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
vi.mock('@/features/theme', () => ({ useThemeCommands: () => {} }))

/** The rows of the settings table. Undefined until the database answers. */
const useStored = create<{ settings: Record<string, string> | undefined }>(() => ({ settings: {} }))
const disk = vi.hoisted(() => ({ isFull: false }))
vi.mock('@/db/settings', () => ({
  settingQuery: (key: string) => ({ key }),
  changeSetting: (key: string, change: (old: string | undefined) => string) => {
    if (disk.isFull) {
      return Promise.reject(new Error('disk full'))
    }
    useStored.setState(({ settings }) => ({
      settings: { ...settings, [key]: change(settings?.[key]) },
    }))
    return Promise.resolve()
  },
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: ({ key }: { key: string }) => {
    const settings = useStored((state) => state.settings)
    const value = settings?.[key]
    return settings && (value === undefined ? [] : [{ value }])
  },
  useLiveAnswer: () => ({}),
}))

beforeEach(() => {
  useCommandStore.setState({ groups: new Map(), armed: false, paletteOpen: false })
  useStored.setState({ settings: {} })
  useUndoStore.setState({ message: undefined })
  left.mockReset()
  setLeavingPage(false)
  build.isDesktopApp = false
  disk.isFull = false
})
afterEach(cleanup)

/** Called when the field of the Items page is left while the page still shows, with what it is told. */
const left = vi.fn<(leavingPage: boolean) => void>()

/** A page whose pane 1 starts on a button, and two more panes beside it. */
function PageWithPanes({ entry = 1 }: { entry?: number }) {
  return (
    <Panes entry={entry}>
      <Pane
        number={1}
        name="list"
        start={() => screen.getByRole('button', { name: 'Start' }).focus()}
      >
        <button type="button">Start</button>
      </Pane>
      <Pane
        number={2}
        name="form"
        start={() => screen.getByRole('button', { name: 'Other' }).focus()}
      >
        <button type="button">Other</button>
      </Pane>
      <Pane number={3} start={() => screen.getByRole('button', { name: 'Third' }).focus()}>
        <button type="button">Third</button>
      </Pane>
    </Panes>
  )
}

const open = async (path: string) => {
  const root = createRootRoute({
    component: () => (
      <AppShell>
        <Outlet />
      </AppShell>
    ),
  })
  const page = (route: string, component = () => null as ReactNode) =>
    createRoute({ getParentRoute: () => root, path: route, component })
  const router = createRouter({
    routeTree: root.addChildren([
      page('/', () => <PageWithPanes />),
      page('/items', () => <input aria-label="Typed" onBlur={() => left(isLeavingPage())} />),
      page('/wallets', () => <PageWithPanes entry={3} />),
      page('/debts'),
      page('/reports'),
      page('/lists'),
      page('/lists/people', () => <PageWithPanes />),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await router.load()
  return router
}

const current = () =>
  screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent)

it('puts Lists after Items and before Settings', async () => {
  await open('/')
  const [sidebar] = screen.getAllByRole('navigation', { name: 'Main' })
  const titles = within(sidebar!)
    .getAllByRole('link')
    .map((link) => link.textContent ?? '')
  const position = (title: string) => titles.findIndex((text) => text.startsWith(title))
  expect(position('Lists')).toBe(position('Items') + 1)
  expect(position('Settings')).toBe(position('Lists') + 1)
})

it('puts Debts after Wallets and opens it with its letter', async () => {
  const user = userEvent.setup()
  const router = await open('/')
  const titles = sidebar()
    .getAllByRole('link')
    .map((link) => link.textContent)
  expect(titles.indexOf('Debts')).toBe(titles.indexOf('Wallets') + 1)

  await user.keyboard('{Control>}b{/Control}d')
  expect(router.state.location.pathname).toBe('/debts')
})

it('puts Reports after Debts, also on the phone', async () => {
  await open('/')
  const navigations = screen.getAllByRole('navigation', { name: 'Main' })
  for (const navigation of navigations) {
    const titles = within(navigation)
      .getAllByRole('link')
      .map((link) => link.textContent)
    expect(titles.indexOf('Reports')).toBe(titles.indexOf('Debts') + 1)
  }
})

it.each(['/', '/items', '/debts', '/lists/people'])(
  'opens Reports from %s with its letter',
  async (path) => {
    const user = userEvent.setup()
    const router = await open(path)
    await user.keyboard('{Control>}b{/Control}f')
    expect(router.state.location.pathname).toBe('/reports')
  },
)

it('marks Lists current on a child route, in the sidebar and on the phone', async () => {
  await open('/lists/people')
  expect(await screen.findAllByRole('link', { name: /Lists/ })).toHaveLength(2)
  expect(current()).toEqual([expect.stringContaining('Lists'), 'Lists'])
})

it('marks the other sections current only on their own page', async () => {
  await open('/items')
  expect(current().every((text) => text?.includes('Items'))).toBe(true)
})

it('marks Transactions current while it has filters in its URL', async () => {
  await open('/?category=["taxi"]')
  expect(current()).toEqual([expect.stringContaining('Transactions'), 'Transactions'])
})

it.each(['/', '/items', '/wallets', '/debts', '/lists/people'])(
  'has the reminder line over the page, outside it, on %s',
  async (path) => {
    await open(path)
    const line = await screen.findByText('The reminder')
    const page = screen.getByRole('main')

    expect(page.contains(line)).toBe(false)
    expect(line.compareDocumentPosition(page)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  },
)

const sidebar = () => within(screen.getAllByRole('navigation', { name: 'Main' })[0]!)

it('shows the letter of each page only while armed, and the prefix all the time', async () => {
  vi.stubGlobal('navigator', { ...navigator, platform: 'MacIntel' })
  await open('/')
  expect(sidebar().getByRole('link', { name: /Items/ }).textContent).toBe('Items')
  expect(sidebar().getByRole('button', { name: /Commands/ }).parentElement?.textContent).toContain(
    '⌃B',
  )

  act(() => useCommandStore.setState({ armed: true }))
  expect(sidebar().getByRole('link', { name: /Items/ }).textContent).toBe('Items⌃B I')
  vi.unstubAllGlobals()
})

it('opens a page with the prefix and its letter', async () => {
  const user = userEvent.setup()
  await open('/')
  await user.keyboard('{Control>}b{/Control}i')
  expect(current().every((text) => text?.includes('Items'))).toBe(true)
})

it('puts the keyboard in pane 1 when a page opens, and with its letter on that page', async () => {
  const user = userEvent.setup()
  await open('/items')
  await user.keyboard('{Control>}b{/Control}t')
  const start = await screen.findByRole('button', { name: 'Start' })
  expect(start.matches(':focus')).toBe(true)

  await user.keyboard('{Control>}b{/Control}2')
  expect(screen.getByRole('button', { name: 'Other' }).matches(':focus')).toBe(true)
  await user.keyboard('{Control>}b{/Control}t')
  expect(screen.getByRole('button', { name: 'Start' }).matches(':focus')).toBe(true)
})

it('moves to pane 1 with the letter of the open page, also when the page opened in another pane', async () => {
  const user = userEvent.setup()
  await open('/wallets')
  expect(screen.getByRole('button', { name: 'Third' }).matches(':focus')).toBe(true)

  await user.keyboard('{Control>}b{/Control}w')
  expect(screen.getByRole('button', { name: 'Start' }).matches(':focus')).toBe(true)
})

it('keeps the open tab of Lists when its letter puts the keyboard in pane 1', async () => {
  const user = userEvent.setup()
  const router = await open('/lists/people')
  await user.keyboard('{Control>}b{/Control}2')

  await user.keyboard('{Control>}b{/Control}l')
  expect(screen.getByRole('button', { name: 'Start' }).matches(':focus')).toBe(true)
  expect(router.state.location.pathname).toBe('/lists/people')
})

const register = (commands: Command[]) =>
  act(() =>
    useCommandStore.setState(({ groups }) => ({
      groups: new Map(groups).set(Symbol('test'), commands),
    })),
  )

const pageCommands: Command[] = [
  { id: 'add', title: 'Add transactions', shortcut: 'prefix n', shortcutPage: '/', run: vi.fn() },
  {
    id: 'new-wallet',
    title: 'New wallet',
    shortcut: 'prefix n',
    shortcutPage: '/wallets',
    run: () => {},
  },
  { id: 'undo', title: 'Undo', shortcut: 'prefix u', run: () => {} },
  { id: 'palette-only', title: 'Delete', run: () => {} },
  { id: 'empty-row', title: 'Empty row', shortcut: 'alt+r', run: () => {} },
]

it('runs the key of the open page after the prefix, and is no longer armed', async () => {
  const user = userEvent.setup()
  await open('/')
  register(pageCommands)
  await user.keyboard('{Control>}b{/Control}')
  await user.keyboard('n')
  expect(pageCommands[0]!.run).toHaveBeenCalled()
  expect(useCommandStore.getState().armed).toBe(false)
})

const paneKeys: Command[] = [
  { id: 'add', title: 'Add transactions', shortcut: 'prefix n', run: () => {} },
  {
    id: 'delete',
    title: 'Delete',
    shortcut: 'prefix x',
    panes: ['list', 'form'],
    run: vi.fn(),
  },
  { id: 'examples', title: 'Examples', shortcut: 'prefix h', panes: ['form'], run: vi.fn() },
  { id: 'undo', title: 'Undo', shortcut: 'prefix u', run: () => {} },
]

const arm = '{Control>}b{/Control}'

it('does nothing with the key of another pane', async () => {
  const user = userEvent.setup()
  await open('/')
  register(paneKeys)
  const examples = paneKeys[2]!.run

  await user.keyboard(`${arm}h`)
  expect(examples).not.toHaveBeenCalled()
  expect(useCommandStore.getState().armed).toBe(false)
  expect(screen.getByRole('button', { name: 'Start' }).matches(':focus')).toBe(true)

  await user.keyboard(`${arm}2${arm}h`)
  expect(examples).toHaveBeenCalledOnce()
})

it('starts the page over after a restore, and forgets what was just entered', async () => {
  await open('/items')
  const user = userEvent.setup()
  const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Typed' })
  await user.type(field(), 'old data')

  await user.click(screen.getByRole('button', { name: 'Restored' }))

  expect(field().value).toBe('')
  expect(forgetEntered).toHaveBeenCalledOnce()
  expect(dropScans).toHaveBeenCalledOnce()
})

it.each([
  ['the web app', false, 'The update prompt', 'The message of a newer desktop app'],
  ['the desktop app', true, 'The message of a newer desktop app', 'The update prompt'],
])('offers an update in the way of %s', async (_, isDesktopApp, shown, notShown) => {
  build.isDesktopApp = isDesktopApp
  await open('/')
  expect(screen.queryAllByText(shown)).toHaveLength(1)
  expect(screen.queryByText(notShown)).toBeNull()
})

it('has the message of a failed automatic backup on every page, after Undo', async () => {
  await open('/items')
  const failure = screen.getByText('The failed automatic backup')
  // Undo stays the next Tab stop after the page.
  const [undo] = screen.getAllByRole('status')
  expect(undo!.compareDocumentPosition(failure)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
})

it('ends the sidebar with Exit and the name of the open profile, folded too', async () => {
  const user = userEvent.setup()
  await open('/')
  const exit = () => sidebar().getByRole('button', { name: 'Exit Real' })
  expect(sidebar().getAllByRole('button').at(-1)).toBe(exit())
  await user.click(exit())
  expect(exitProfile).toHaveBeenCalledOnce()

  await user.click(sidebar().getByRole('button', { name: 'Fold sidebar' }))
  expect(exit().title).toBe('Exit Real')
})

it('exits the profile with the command "Exit profile"', async () => {
  exitProfile.mockClear()
  const user = userEvent.setup()
  await open('/items')

  await user.keyboard('{Control>}k{/Control}')
  await user.keyboard('Exit profile{Enter}')

  expect(exitProfile).toHaveBeenCalledOnce()
})

it.each(['/', '/items', '/wallets', '/lists/people'])(
  'exits the profile with the prefix and Shift+Q on %s, and not with q alone',
  async (path) => {
    exitProfile.mockClear()
    const user = userEvent.setup()
    await open(path)

    await user.keyboard('{Control>}b{/Control}q')
    expect(exitProfile).not.toHaveBeenCalled()
    await user.keyboard('{Control>}b{/Control}{Shift>}Q{/Shift}')

    expect(exitProfile).toHaveBeenCalledOnce()
  },
)

it('exits the profile by key while typing, and types nothing', async () => {
  exitProfile.mockClear()
  const user = userEvent.setup()
  await open('/items')
  const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Typed' })
  await user.click(field)

  await user.keyboard('{Control>}b{/Control}{Shift>}Q{/Shift}')

  expect(exitProfile).toHaveBeenCalledOnce()
  expect(field.value).toBe('')
})

const exitRow = () => sidebar().getByRole('button', { name: /^Exit Real/ })

it('shows the key of Exit in the sidebar while armed, folded too', async () => {
  const user = userEvent.setup()
  await open('/')
  expect(exitRow().textContent).toBe('Exit Real')

  await user.keyboard('{Control>}b{/Control}')
  expect(exitRow().textContent).toContain('Shift+Q')

  await user.keyboard('b{Control>}b{/Control}')
  expect(isFolded()).toBe(true)
  expect(exitRow().textContent).toContain('Shift+Q')
})

const isFolded = () => screen.queryByText('Money Tale') === null
const message = () => useUndoStore.getState().message?.text

describe('the folded sidebar', () => {
  it('folds and unfolds with the prefix and b, also from inside a text field', async () => {
    const user = userEvent.setup()
    await open('/items')
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Typed' })
    await user.click(field)

    await user.keyboard('{Control>}b{/Control}b')
    expect(isFolded()).toBe(true)
    await user.keyboard('{Control>}b{/Control}b')
    expect(isFolded()).toBe(false)
    expect(field.value).toBe('')
    expect(field.matches(':focus')).toBe(true)
  })

  it('folds and unfolds with its button, which says what it will do', async () => {
    const user = userEvent.setup()
    await open('/')
    await user.click(sidebar().getByRole('button', { name: 'Fold sidebar' }))
    expect(isFolded()).toBe(true)
    await user.click(sidebar().getByRole('button', { name: 'Unfold sidebar' }))
    expect(isFolded()).toBe(false)
  })

  it.each([
    ['folded', {}, 'Fold sidebar', false],
    ['unfolded', { 'sidebar-folded': '1' }, 'Unfold sidebar', true],
  ])('says so when it cannot be %s, and stays as it was', async (_, settings, button, folded) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    useStored.setState({ settings })
    disk.isFull = true
    const user = userEvent.setup()
    await open('/')

    await user.click(sidebar().getByRole('button', { name: button }))
    expect(message()).toBe('Could not fold the sidebar.')
    expect(isFolded()).toBe(folded)

    act(() => useUndoStore.setState({ message: undefined }))
    await user.keyboard('{Control>}b{/Control}b')
    expect(message()).toBe('Could not fold the sidebar.')
    expect(isFolded()).toBe(folded)
    vi.restoreAllMocks()
  })

  it('says nothing when it folds', async () => {
    const user = userEvent.setup()
    await open('/')
    await user.click(sidebar().getByRole('button', { name: 'Fold sidebar' }))
    expect(useUndoStore.getState().message).toBeUndefined()
  })

  it('stays as it is when the prefix is pressed twice', async () => {
    const user = userEvent.setup()
    const router = await open('/items')
    await user.keyboard('{Control>}bb{/Control}')
    expect(isFolded()).toBe(false)
    expect(useCommandStore.getState().armed).toBe(false)
    expect(router.state.location.pathname).toBe('/items')
  })

  it('is as it was left, and unfolded until the database answers', async () => {
    useStored.setState({ settings: undefined })
    await open('/')
    expect(isFolded()).toBe(false)
    act(() => useStored.setState({ settings: { 'sidebar-folded': '1' } }))
    expect(isFolded()).toBe(true)
  })

  it('opens every page by its icon, which has the name of the page', async () => {
    useStored.setState({ settings: { 'sidebar-folded': '1' } })
    const user = userEvent.setup()
    const router = await open('/')
    const links = sidebar().getAllByRole('link')
    expect(links.map((link) => link.title)).toEqual([
      'Transactions',
      'Wallets',
      'Debts',
      'Reports',
      'Categories',
      'Items',
      'Lists',
      'Settings',
    ])
    await user.click(sidebar().getByRole('link', { name: 'Debts' }))
    expect(router.state.location.pathname).toBe('/debts')
    expect(current()).toEqual(['Debts', 'Debts'])

    await user.click(sidebar().getByRole('button', { name: 'Commands' }))
    expect(screen.getByRole('dialog', { name: 'Commands' })).toBeTruthy()
  })

  it('shows the letters while armed, and keeps the names of the pages', async () => {
    useStored.setState({ settings: { 'sidebar-folded': '1' } })
    await open('/')
    act(() => useCommandStore.setState({ armed: true }))

    expect(sidebar().getByRole('link', { name: 'Debts' }).textContent).toBe('DebtsD')
    expect(sidebar().getByRole('button', { name: 'Unfold sidebar' }).textContent).toBe(
      'Unfold sidebarB',
    )
  })
})

const typedField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Typed' })

describe('a field that saves when it is left', () => {
  it('is left before a key opens another page', async () => {
    const user = userEvent.setup()
    const router = await open('/items')
    await user.click(typedField())
    left.mockReset()

    await user.keyboard('{Control>}b{/Control}t')
    expect(router.state.location.pathname).toBe('/')
    expect(left).toHaveBeenCalledExactlyOnceWith(true)
    await waitFor(() => expect(isLeavingPage()).toBe(false))
  })

  it('is left before Back opens the page before', async () => {
    const user = userEvent.setup()
    const router = await open('/')
    await act(() => router.navigate({ to: '/items' }))
    await user.click(typedField())
    left.mockReset()

    act(() => router.history.back())
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(left).toHaveBeenCalledExactlyOnceWith(true)
    await waitFor(() => expect(isLeavingPage()).toBe(false))
  })

  it('keeps the keyboard while only the search part of the address changes', async () => {
    const user = userEvent.setup()
    const router = await open('/items')
    await user.click(typedField())
    left.mockReset()

    await act(() => router.navigate({ to: '/items', search: { text: 'a' } }))
    expect(router.state.location.search).toEqual({ text: 'a' })
    expect(left).not.toHaveBeenCalled()
    expect(typedField().matches(':focus')).toBe(true)
    expect(isLeavingPage()).toBe(false)
  })
})
