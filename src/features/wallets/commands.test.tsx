import { cleanup, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allCommands,
  usableCommands,
  useCommandStore,
  prefixCommands,
} from '@/shared/commands/commands'
import { useWalletsCommands } from './commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenWallet } from './stores/chosen-wallet'

const moveWallet = vi.hoisted(() => vi.fn<(id: string, direction: string) => Promise<void>>())
const route = vi.hoisted(() => ({ pathname: '/wallets' }))
const stored = vi.hoisted(() => ({
  wallets: [] as { id: string; archived: number }[],
  uses: undefined as { hasTransactions: number; inHeader: number } | undefined,
}))
const archiveWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const unarchiveWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const deleteWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<unknown>>())
const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => stored.wallets,
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && stored.uses && [stored.uses],
    isCurrent: stored.uses !== undefined,
  }),
}))
vi.mock('@/db/transactions', () => ({}))
vi.mock('@/db/wallets', () => ({
  countWallet: vi.fn(),
  moveWallet,
  archiveWallet,
  unarchiveWallet,
  deleteWallet,
  restoreWallet: vi.fn(),
  walletsQuery: {},
  walletUsesQuery: () => ({}),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/wallets'
  navigate.mockReset()
  moveWallet.mockReset().mockResolvedValue()
  archiveWallet.mockReset().mockResolvedValue()
  unarchiveWallet.mockReset().mockResolvedValue()
  deleteWallet.mockReset().mockResolvedValue({ id: 'a', name: 'Cash' })
  stored.wallets = [
    { id: 'a', archived: 0 },
    { id: 'z', archived: 1 },
  ]
  stored.uses = { hasTransactions: 0, inHeader: 0 }
  useUndoStore.setState({ message: undefined })
  useChosenWallet.setState({ chosen: undefined })
})

it('offers New wallet on the n key, which opens the empty form', () => {
  renderHook(() => useWalletsCommands())
  const command = allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'New wallet',
  )
  expect(command?.shortcut).toBe('prefix n')
  expect(command?.shortcutPage).toBe('/wallets')

  command?.run()
  expect(useChosenWallet.getState().chosen).toBe('new')
  expect(navigate).not.toHaveBeenCalled()
})

it('takes the user to the Wallets page with the empty form when run from another page', () => {
  route.pathname = '/settings'
  renderHook(() => useWalletsCommands())
  expect(titles()).toContain('New wallet')
  find('New wallet')?.run()
  expect(navigate).toHaveBeenCalledWith({ to: '/wallets' })
  expect(useChosenWallet.getState().chosen).toBe('new')
})

const find = (title: string) => {
  renderHook(() => useWalletsCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}

const movesOffered = () => titles().filter((title) => title.startsWith('Move wallet'))

describe('moving the chosen wallet', () => {
  beforeEach(() => {
    stored.wallets = [
      { id: 'a', archived: 0 },
      { id: 'z', archived: 1 },
      { id: 'b', archived: 0 },
      { id: 'c', archived: 0 },
    ]
  })

  it('moves it up on Alt + Up and down on Alt + Down', () => {
    useChosenWallet.setState({ chosen: 'b' })
    const up = find('Move wallet up')
    const down = find('Move wallet down')
    expect([up?.shortcut, down?.shortcut]).toEqual(['alt+arrowup', 'alt+arrowdown'])

    up?.run()
    down?.run()
    expect(moveWallet.mock.calls).toEqual([
      ['b', 'up'],
      ['b', 'down'],
    ])
  })

  it.each([
    ['a', ['Move wallet down']],
    ['b', ['Move wallet up', 'Move wallet down']],
    ['c', ['Move wallet up']],
  ])('offers for the wallet %s, among the active ones, only %j', (chosen, offered) => {
    useChosenWallet.setState({ chosen })
    renderHook(() => useWalletsCommands())
    expect(movesOffered()).toEqual(offered)
  })

  it('keeps the wallet chosen and focuses it in the list afterwards', async () => {
    render(<button id="wallet-b">Cash</button>)
    useChosenWallet.setState({ chosen: 'b' })
    find('Move wallet up')?.run()
    await vi.waitFor(() => expect(screen.getByRole('button').matches(':focus')).toBe(true))
    expect(useChosenWallet.getState().chosen).toBe('b')
  })

  it.each([undefined, 'new', 'gone', 'z'])(
    'offers neither while the chosen wallet is %s, where z is archived',
    (chosen) => {
      useChosenWallet.setState({ chosen })
      renderHook(() => useWalletsCommands())
      expect(movesOffered()).toEqual([])
    },
  )

  it('offers neither on other pages', () => {
    route.pathname = '/settings'
    useChosenWallet.setState({ chosen: 'b' })
    renderHook(() => useWalletsCommands())
    expect(movesOffered()).toEqual([])
  })
})

describe('counting the chosen wallet', () => {
  it('has the m key on the Wallets page', () => {
    useChosenWallet.setState({ chosen: 'a' })
    expect(find('Count wallet')).toMatchObject({
      shortcut: 'prefix m',
      shortcutPage: '/wallets',
      usable: true,
    })
  })

  it.each([undefined, 'new', 'gone', 'z'])(
    'cannot be used while the chosen wallet is %s, where z is archived',
    (chosen) => {
      useChosenWallet.setState({ chosen })
      expect(find('Count wallet')?.usable).toBe(false)
    },
  )

  it('cannot be used on other pages', () => {
    route.pathname = '/settings'
    useChosenWallet.setState({ chosen: 'a' })
    expect(find('Count wallet')?.usable).toBe(false)
  })
})

/** The keys after the prefix there, which alone go by the active pane. */
const keysIn = (pane: string | undefined) =>
  prefixCommands(useCommandStore.getState().groups, '/wallets', pane).map(({ title }) => title)

const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

describe('archiving, bringing back and deleting the chosen wallet', () => {
  it('offers Archive on prefix a and Delete on prefix x for a wallet in the list', () => {
    useChosenWallet.setState({ chosen: 'a' })
    renderHook(() => useWalletsCommands())
    expect(titles()).toEqual(expect.arrayContaining(['Archive wallet', 'Delete wallet']))
    expect(titles()).not.toContain('Bring wallet back')
    expect(find('Archive wallet')).toMatchObject({
      shortcut: 'prefix a',
      shortcutPage: '/wallets',
    })
    expect(find('Delete wallet')).toMatchObject({ shortcut: 'prefix x', shortcutPage: '/wallets' })
  })

  it.each([['a'], ['z']])('offers none of them on other pages, for the wallet %s', (chosen) => {
    route.pathname = '/settings'
    useChosenWallet.setState({ chosen })
    renderHook(() => useWalletsCommands())
    expect(titles()).not.toContain('Archive wallet')
    expect(titles()).not.toContain('Bring wallet back')
    expect(titles()).not.toContain('Delete wallet')
  })

  it('offers only Bring back for an archived wallet', () => {
    useChosenWallet.setState({ chosen: 'z' })
    renderHook(() => useWalletsCommands())
    expect(titles()).toContain('Bring wallet back')
    expect(titles()).not.toContain('Archive wallet')
    expect(titles()).not.toContain('Delete wallet')
  })

  it.each([undefined, 'new', 'gone'])(
    'offers none of them while the chosen wallet is %s',
    (chosen) => {
      useChosenWallet.setState({ chosen })
      renderHook(() => useWalletsCommands())
      expect(titles()).not.toContain('Archive wallet')
      expect(titles()).not.toContain('Bring wallet back')
      expect(titles()).not.toContain('Delete wallet')
    },
  )

  it.each([
    ['with transactions', { hasTransactions: 1, inHeader: 0 }],
    ['in the header of a receipt', { hasTransactions: 0, inHeader: 1 }],
    ['whose uses are not known yet', undefined],
  ])('does not offer Delete for a wallet %s, but still Archive', (_, uses) => {
    stored.uses = uses
    useChosenWallet.setState({ chosen: 'a' })
    renderHook(() => useWalletsCommands())
    expect(titles()).not.toContain('Delete wallet')
    expect(titles()).toContain('Archive wallet')
  })

  it('archives, brings back and deletes the chosen wallet, each with a message', async () => {
    useChosenWallet.setState({ chosen: 'a' })
    find('Archive wallet')?.run()
    await vi.waitFor(() => expect(archiveWallet).toHaveBeenCalledWith('a'))
    await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Wallet archived.'))

    find('Delete wallet')?.run()
    await vi.waitFor(() => expect(deleteWallet).toHaveBeenCalledWith('a'))
    await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Wallet deleted.'))
    expect(useChosenWallet.getState().chosen).toBeUndefined()
  })

  it.each([
    ['a', ['Count wallet', 'Archive wallet', 'Delete wallet']],
    ['z', ['Bring wallet back']],
  ])('has the keys of the wallet %s in the list and in the form alone', (chosen, keys) => {
    useChosenWallet.setState({ chosen })
    renderHook(() => useWalletsCommands())
    for (const pane of ['list', 'form']) {
      expect(keysIn(pane)).toEqual(expect.arrayContaining(['New wallet', ...keys]))
    }
    expect(keysIn('other')).toContain('New wallet')
    for (const key of keys) {
      expect(keysIn('other')).not.toContain(key)
    }
  })

  it('brings the chosen archived wallet back', async () => {
    useChosenWallet.setState({ chosen: 'z' })
    find('Bring wallet back')?.run()
    await vi.waitFor(() => expect(unarchiveWallet).toHaveBeenCalledWith('z'))
  })
})

it('lists every key of the page on other pages too', () => {
  route.pathname = '/settings'
  renderHook(() => useWalletsCommands())
  const keys = allCommands(useCommandStore.getState().groups)
    .filter(({ shortcutPage }) => shortcutPage === '/wallets')
    .map(({ shortcut }) => shortcut)
  expect(keys).toEqual(['n', 'm', 'a', 'a', 'x', 'h'].map((key) => `prefix ${key}`))
})

describe('showing and hiding the archived wallets', () => {
  const title = 'Show or hide the archived wallets'

  it('opens the folded list with prefix h, and closes it with the keyboard on its title', () => {
    render(
      <details id="archived-wallets">
        <summary>Archived (1)</summary>
        <button type="button">Old card</button>
      </details>,
    )
    const details = screen.getByRole<HTMLDetailsElement>('group')
    const command = find(title)
    expect(command).toMatchObject({ shortcut: 'prefix h', shortcutPage: '/wallets', usable: true })
    command?.run()
    expect(details.open).toBe(true)

    screen.getByRole('button', { name: 'Old card' }).focus()
    command?.run()
    expect(details.open).toBe(false)
    expect(screen.getByText('Archived (1)').matches(':focus')).toBe(true)
  })

  it('cannot be used with no archived wallet, or on other pages', () => {
    stored.wallets = [{ id: 'a', archived: 0 }]
    expect(find(title)?.usable).toBe(false)
    cleanup()
    stored.wallets = [{ id: 'z', archived: 1 }]
    route.pathname = '/settings'
    expect(find(title)?.usable).toBe(false)
  })
})
