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
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SettingsPage } from '@/features/settings'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { AppShell } from './app-shell'
import { sections } from './sections'

// Every feature registers its real commands. None of them needs an answer of the database.
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => undefined,
  useLiveAnswer: () => ({}),
}))

beforeEach(() => {
  useCommandStore.setState({
    groups: new Map(),
    armed: false,
    paletteOpen: false,
    shortcutsOpen: false,
  })
})
afterEach(cleanup)

/** A page of one field for every named pane, numbered in the order given. */
function PageOfPanes({ names }: { names: string[] }) {
  return (
    <Panes entry={1}>
      {names.map((name, index) => (
        <Pane
          key={name}
          number={index + 1}
          name={name}
          start={(pane) => pane.querySelector('input')!.focus()}
        >
          <input aria-label={`In the ${name}`} />
        </Pane>
      ))}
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
  const page = (route: string, component: () => ReactNode) =>
    createRoute({ getParentRoute: () => root, path: route, component })
  const router = createRouter({
    routeTree: root.addChildren([
      page('/', () => <PageOfPanes names={['list', 'add', 'quick line', 'photo']} />),
      page('/wallets', () => <PageOfPanes names={['list', 'form']} />),
      page('/items', () => null),
      page('/settings', SettingsPage),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await router.load()
  return router
}

const arm = '{Control>}b{/Control}'
const field = (pane: string) => screen.getByRole('textbox', { name: `In the ${pane}` })
const dialog = () => screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })

it.each([
  ['/', 'list'],
  ['/wallets', 'form'],
])('opens on %s with the prefix and ?, also from a text field', async (path, pane) => {
  const user = userEvent.setup()
  await open(path)
  // Behind the dialog the page has no roles.
  const typed = field(pane) as HTMLInputElement
  await user.click(typed)

  await user.keyboard(`${arm}?`)
  expect(dialog()).toBeTruthy()
  expect(typed.value).toBe('')
})

it('holds the other keys while open, and Esc closes it and gives the keyboard back', async () => {
  const user = userEvent.setup()
  const router = await open('/wallets')
  const typed = field('form')
  await user.click(typed)
  await user.keyboard(`${arm}?`)

  await user.keyboard(`${arm}i`)
  expect(router.state.location.pathname).toBe('/wallets')
  expect(dialog()).toBeTruthy()

  await user.keyboard('{Escape}')
  expect(dialog()).toBeNull()
  await waitFor(() => expect(typed.matches(':focus')).toBe(true))

  await user.keyboard(`${arm}i`)
  expect(router.state.location.pathname).toBe('/items')
})

const headings = (level: 3 | 4) =>
  within(dialog()!)
    .getAllByRole('heading', { level })
    .map((heading) => heading.textContent)

/** The keys under a heading, as "Ctrl+B X Transaction: delete". */
function keysUnder(group: string, subgroup?: string) {
  const found = within(dialog()!).getByRole('group', { name: group })
  const list = subgroup ? within(found).getByRole('group', { name: subgroup }) : found
  const titles = within(list).getAllByRole('term')
  return within(list)
    .getAllByRole('definition')
    .map((key, index) => `${key.textContent} ${titles[index]!.textContent}`)
}

const openDialog = async (path: string, pane?: string) => {
  const user = userEvent.setup()
  await open(path)
  if (pane) {
    await user.click(field(pane))
  }
  await user.keyboard(`${arm}?`)
  return user
}

const listed: Record<string, string[] | Record<string, string[]>> = {
  General: [
    'Ctrl K Open commands',
    'Ctrl+B U Undo',
    'Ctrl+B ? Keyboard shortcuts',
    '↑ Choose the wallet above, in the list',
    '↓ Choose the wallet below, in the list',
    'Enter Save the form',
  ],
  Navigation: [
    'Ctrl+B T Go to Transactions',
    'Ctrl+B W Go to Wallets',
    'Ctrl+B D Go to Debts',
    'Ctrl+B F Go to Reports',
    'Ctrl+B C Go to Categories',
    'Ctrl+B I Go to Items',
    'Ctrl+B L Go to Lists',
    'Ctrl+B S Go to Settings',
    'Ctrl+B B Fold the sidebar',
    'Ctrl+B 1 Go to pane 1',
    'Ctrl+B 2 Go to pane 2',
    'Ctrl+B 3 Go to pane 3',
    'Ctrl+B Tab Next pane',
    'Ctrl+B Shift+Tab Previous pane',
    'Ctrl+B Shift+Q Exit profile',
  ],
  Transactions: {
    Page: [
      'Ctrl+B / Search transactions',
      'Ctrl+B \\ Advanced search',
      'Ctrl+B Q Transactions to finish',
      'Ctrl+B N Add transactions',
      'Ctrl+B R Receipt: start',
      'Ctrl+B M Scan a receipt',
      'Ctrl+B V List: choose the wallet',
      'Ctrl+B [ List: previous month',
      'Ctrl+B ] List: next month',
      'Ctrl+B A List: select all',
    ],
    List: [
      'Ctrl+B Y Export the matches as CSV',
      'Ctrl+B K Receipt: continue',
      'Ctrl+B O Transaction: take out of the receipt',
      'Ctrl+B H Price history',
      'Ctrl+B P Transaction: add to the open receipt',
      'Ctrl+B X Transaction: delete',
      'Ctrl+B E Selected transactions: change',
      'Ctrl+B X Selected transactions: delete',
      'Ctrl+B Z Selected transactions: clear the selection',
    ],
    'Search form': ['Ctrl+B Z Advanced search: clear all'],
    Selection: [
      'Ctrl+B E Selected transactions: change',
      'Ctrl+B X Selected transactions: delete',
      'Ctrl+B Z Selected transactions: clear the selection',
      'Ctrl+B H Selected transactions: empty the field',
      'Ctrl+B G Selected transactions: deselect those that refused',
    ],
    Details: [
      'Ctrl+B K Receipt: continue',
      'Ctrl+B O Transaction: take out of the receipt',
      'Ctrl+B H Price history',
      'Ctrl+B P Transaction: add to the open receipt',
      'Ctrl+B X Transaction: delete',
    ],
    'Add pane': [
      'Alt R Add pane: empty row',
      'Alt A Add pane: repeat the last row',
      'Alt M Next row to check',
      'Alt C Add pane: clear just entered',
      'Alt [ Add pane: date a day back',
      'Alt ] Add pane: date a day forward',
      'Ctrl+B Z Scan: stop',
      'Ctrl+B G Failed scan: scan again',
      'Ctrl+B K Receipt: continue',
      'Ctrl+B O Transaction: take out of the receipt',
      'Ctrl+B P Transaction: add to the open receipt',
      'Ctrl+B X Transaction: delete',
      'Ctrl+B X Just entered: delete the row',
      'Ctrl Enter Accept the scan',
    ],
    'Quick line': ['Ctrl+B H Quick line: show or hide the examples'],
  },
  Wallets: [
    'Ctrl+B N New wallet',
    'Alt ↑ Move wallet up',
    'Alt ↓ Move wallet down',
    'Ctrl+B M Count wallet',
    'Ctrl+B A Archive wallet',
    'Ctrl+B A Bring wallet back',
    'Ctrl+B X Delete wallet',
    'Ctrl+B H Show or hide the archived wallets',
  ],
  Debts: [
    'Ctrl+B P Settle debt',
    'Ctrl+B G Forgive the rest',
    'Ctrl+B J Open the person in People',
  ],
  Reports: ['Ctrl+B [ Reports: previous month or year', 'Ctrl+B ] Reports: next month or year'],
  Categories: [
    'Ctrl+B N New category',
    'Ctrl+B [ Categories: previous tab',
    'Ctrl+B ] Categories: next tab',
    'Ctrl+B H Show or hide the archived categories',
    'Ctrl+B M Merge category',
    'Ctrl+B A Archive category',
    'Ctrl+B A Bring category back',
    'Ctrl+B X Delete category',
  ],
  Items: [
    'Ctrl+B N New item',
    'Ctrl+B H Price history',
    'Ctrl+B M Merge item',
    'Ctrl+B X Delete item',
    'Ctrl+B P New product',
    'Ctrl+B M Merge product',
    'Ctrl+B X Delete product',
    'Ctrl+B V Move product',
  ],
  Lists: [
    'Ctrl+B P People',
    'Ctrl+B E Events',
    'Ctrl+B G Tags',
    'Ctrl+B O Shops',
    'Ctrl+B N Units',
    'Ctrl+B [ Lists: previous tab',
    'Ctrl+B ] Lists: next tab',
    'Ctrl+B M Merge list entry',
    'Ctrl+B X Delete list entry',
    'Ctrl+B J Open the debts of the person',
  ],
  Settings: [
    'Ctrl+B E Change the first rate',
    'Ctrl+B H Show or hide all rates',
    'Ctrl+B K Back up now',
    'Ctrl+B R Restore a backup',
    'Ctrl+B A Ask again to protect the data from clearing',
  ],
}

const sorted = (keys: string[]) => keys.toSorted((a, b) => a.localeCompare(b))

it('lists every key under its heading, also those that cannot be used now', async () => {
  await openDialog('/items')

  for (const [group, keys] of Object.entries(listed)) {
    if (Array.isArray(keys)) {
      expect(sorted(keysUnder(group)), group).toEqual(sorted(keys))
    } else {
      for (const [subgroup, under] of Object.entries(keys)) {
        expect(sorted(keysUnder(group, subgroup)), subgroup).toEqual(sorted(under))
      }
    }
  }
  expect(dialog()!.textContent).toContain('Ctrl+B is the prefix')
  // A command with no heading would be left out without a word.
  const titles = within(dialog()!)
    .getAllByRole('term')
    .map((title) => title.textContent)
  const withKey = allCommands(useCommandStore.getState().groups).filter(({ shortcut }) => shortcut)
  expect(titles).toEqual(expect.arrayContaining(withKey.map(({ title }) => title)))
})

it('gives no command the key that opens a section', async () => {
  await open('/items')

  const sectionKeys = new Set(sections.map(({ shortcut }) => shortcut))
  // The commands that open the sections are the ones under Navigation that have these keys.
  const taken = allCommands(useCommandStore.getState().groups)
    .filter(
      ({ shortcut, group }) =>
        shortcut !== undefined && sectionKeys.has(shortcut) && group !== 'Navigation',
    )
    .map(({ title }) => title)
  expect(taken).toEqual([])
})

const panes = [
  'Page',
  'List',
  'Photo',
  'Search form',
  'Selection',
  'Details',
  'Add pane',
  'Quick line',
]
const pages = [
  'Transactions',
  'Wallets',
  'Debts',
  'Reports',
  'Categories',
  'Items',
  'Lists',
  'Settings',
]
const first = (name: string, names: string[]) => [name, ...names.filter((other) => other !== name)]

it.each([
  ['add', 'Add pane'],
  ['quick line', 'Quick line'],
  ['list', 'List'],
  ['photo', 'Photo'],
])('starts with Transactions, and in it with the pane of the keyboard: %s', async (pane, under) => {
  await openDialog('/', pane)

  expect(headings(3)).toEqual(['Transactions', 'General', 'Navigation', ...pages.slice(1)])
  expect(headings(4)).toEqual(first(under, panes))
})

it('starts with the group of the open page, and leaves the panes of Transactions in order', async () => {
  await openDialog('/wallets', 'list')

  expect(headings(3)).toEqual([
    'Wallets',
    ...first('Wallets', ['General', 'Navigation', ...pages]).slice(1),
  ])
  expect(headings(4)).toEqual(panes)
})

it('lists a key once, also while a part of the page has it too', async () => {
  const change = { id: 'change-rate', title: 'Change rate', shortcut: 'prefix e' } as const
  const user = userEvent.setup()
  await open('/items')
  act(() =>
    useCommandStore.setState(({ groups }) => ({
      groups: new Map(groups)
        .set(Symbol('card'), [{ ...change, group: 'Settings', run: () => {} }])
        .set(Symbol('shell'), [{ ...change, group: 'Settings', usable: false, run: () => {} }]),
    })),
  )
  await user.keyboard(`${arm}?`)

  expect(within(dialog()!).getAllByText('Change rate')).toHaveLength(1)
})

it('opens from the button of its row in Settings, which shows the key while armed', async () => {
  const user = userEvent.setup()
  await open('/settings')
  const show = screen.getByRole('button', { name: 'Show' })
  expect(screen.getByText('Keyboard shortcuts').parentElement?.textContent.trim()).toBe(
    'Keyboard shortcutsShow',
  )
  await user.keyboard(arm)
  expect(show.textContent).toBe('Show ?')
  await user.keyboard('{Escape}')

  await user.click(show)
  expect(headings(3)[0]).toBe('Settings')
})

it('opens on Settings with the prefix and ?', async () => {
  await openDialog('/settings')

  expect(headings(3)[0]).toBe('Settings')
})

it('is in the command palette by its name', async () => {
  const user = userEvent.setup()
  await open('/wallets')
  const typed = field('form')
  await user.click(typed)

  await user.keyboard('{Control>}k{/Control}')
  await user.type(await screen.findByRole('combobox'), 'keyboard shortcuts')
  await user.keyboard('{Enter}')
  await waitFor(() => expect(dialog()).toBeTruthy())
  expect(headings(3)[0]).toBe('Wallets')

  await user.keyboard('{Escape}')
  await waitFor(() => expect(typed.matches(':focus')).toBe(true))
})

it('gives the keyboard back to a part of the page that holds it, not to a control in it', async () => {
  const user = userEvent.setup()
  await open('/settings')
  const page = screen.getByRole('region', { name: 'Settings' })
  await waitFor(() => expect(page.matches(':focus')).toBe(true))

  await user.keyboard(`${arm}?`)
  await user.keyboard('{Escape}')
  await waitFor(() => expect(dialog()).toBeNull())
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(page.matches(':focus')).toBe(true)
})
