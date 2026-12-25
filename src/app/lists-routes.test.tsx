import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Fragment, StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { routeTree } from '@/routeTree.gen'

// The real root needs the database and the app shell. This one only listens for the keys.
vi.mock('@/routes/__root', async () => {
  const { useRouterState } = await import('@tanstack/react-router')
  const { useListsCommands } = await import('@/features/lists')
  const { useShortcutListener } = await import('@/shared/commands/commands')
  const Root = () => {
    useListsCommands()
    useShortcutListener(useRouterState({ select: (state) => state.location.pathname }))
    return <Outlet />
  }
  return { Route: createRootRoute({ component: Root }) }
})
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
const stored = vi.hoisted(() => ({ entries: [] as unknown[] }))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { latestOf?: string }) =>
    query.latestOf === undefined ? stored.entries : [],
}))
// The debts of a person load more database modules, which need a database to load.
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/people', () => ({
  peopleUsesQuery: {},
  latestTransactionsOfPersonQuery: (latestOf: string) => ({ latestOf }),
  addPerson: vi.fn(),
  savePerson: vi.fn(),
  mergePerson: vi.fn(),
  deletePerson: vi.fn(),
  restorePerson: vi.fn(),
}))
vi.mock('@/db/events', () => ({
  eventsUsesQuery: {},
  latestTransactionsOfEventQuery: (latestOf: string) => ({ latestOf }),
  addEvent: vi.fn(),
  saveEvent: vi.fn(),
  mergeEvent: vi.fn(),
  deleteEvent: vi.fn(),
  restoreEvent: vi.fn(),
}))
vi.mock('@/db/tags', () => ({
  tagsUsesQuery: {},
  latestTransactionsOfTagQuery: (latestOf: string) => ({ latestOf }),
  addTag: vi.fn(),
  saveTag: vi.fn(),
  mergeTag: vi.fn(),
  deleteTag: vi.fn(),
  restoreTag: vi.fn(),
}))
vi.mock('@/db/shops', () => ({
  shopsUsesQuery: {},
  latestTransactionsOfShopQuery: (latestOf: string) => ({ latestOf }),
  addShop: vi.fn(),
  saveShop: vi.fn(),
  mergeShop: vi.fn(),
  deleteShop: vi.fn(),
  restoreShop: vi.fn(),
}))
vi.mock('@/db/units', () => ({
  unitsUsesQuery: {},
  latestTransactionsOfUnitQuery: (latestOf: string) => ({ latestOf }),
  addUnit: vi.fn(),
  saveUnit: vi.fn(),
  mergeUnit: vi.fn(),
  deleteUnit: vi.fn(),
  restoreUnit: vi.fn(),
}))

beforeEach(() => {
  stored.entries = [{ id: 'wife', name: 'Wife', uses: 3 }]
})
afterEach(cleanup)

const open = async (path: string, Wrapper: typeof Fragment = Fragment) => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <Wrapper>
      <RouterProvider router={router} />
    </Wrapper>,
  )
  await router.load()
  return router
}

it('sends /lists to the People tab', async () => {
  const router = await open('/lists')
  expect(await screen.findByRole('region', { name: 'People' })).toBeTruthy()
  expect(router.state.location.pathname).toBe('/lists/people')
})

it('draws the title and the tab row above the People list, with the tab current', async () => {
  await open('/lists/people')
  expect(await screen.findByRole('heading', { name: 'Lists' })).toBeTruthy()
  const tab = screen.getByRole('link', { name: 'People' })
  expect(tab.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('button', { name: /@Wife/ })).toBeTruthy()
})

it('opens a person by the URL', async () => {
  await open('/lists/people?person=wife')
  expect(await screen.findByRole('heading', { name: 'Wife' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'People' }).getAttribute('aria-current')).toBe('page')
})

it('opens the People tab from its link', async () => {
  const user = userEvent.setup()
  const router = await open('/lists/people')
  await user.click(await screen.findByRole('link', { name: 'People' }))
  expect(router.state.location.pathname).toBe('/lists/people')
})

it.each([
  ['Events', '/lists/events', 'Events'],
  ['Tags', '/lists/tags', 'Tags'],
  ['Shops', '/lists/shops', 'Shops'],
  ['Units', '/lists/units', 'Units'],
])(
  'opens the %s tab from its link, with the tab current and its list shown',
  async (title, path, region) => {
    const user = userEvent.setup()
    const router = await open('/lists/people')
    await user.click(await screen.findByRole('link', { name: title }))

    expect(router.state.location.pathname).toBe(path)
    expect(await screen.findByRole('region', { name: region })).toBeTruthy()
    expect(screen.getByRole('link', { name: title }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'People' }).hasAttribute('aria-current')).toBe(false)
  },
)

it('opens a tab by its URL after a reload', async () => {
  await open('/lists/shops')
  expect(await screen.findByRole('region', { name: 'Shops' })).toBeTruthy()
})

it.each([
  ['e', '/lists/people', '/lists/events'],
  ['g', '/lists/people', '/lists/tags'],
  ['o', '/lists/people', '/lists/shops'],
  ['n', '/lists/people', '/lists/units'],
  ['p', '/lists/shops', '/lists/people'],
])('opens the tab with the prefix and %s while on the Lists page', async (key, from, to) => {
  const user = userEvent.setup()
  const router = await open(from)
  await screen.findByRole('heading', { name: 'Lists' })
  await user.keyboard(`{Control>}b{/Control}${key}`)

  await waitFor(() => expect(router.state.location.pathname).toBe(to))
})

it('puts the keyboard on the first row of the tab its prefix key opens', async () => {
  const user = userEvent.setup()
  await open('/lists/people')
  await screen.findByRole('heading', { name: 'Lists' })
  await user.keyboard('{Control>}b{/Control}g')

  const tags = await screen.findByRole('region', { name: 'Tags' })
  await waitFor(() =>
    expect(within(tags).getByRole('button', { name: /Wife/ }).matches(':focus')).toBe(true),
  )
})

it('reaches the tab row from the list with Tab, as one stop', async () => {
  const user = userEvent.setup()
  await open('/lists/people')
  const row = await screen.findByRole('button', { name: /Wife/ })
  await waitFor(() => expect(row.matches(':focus')).toBe(true))

  await user.tab({ shift: true })
  expect(screen.getByRole('link', { name: 'People' }).matches(':focus')).toBe(true)
  await user.tab()
  expect(row.matches(':focus')).toBe(true)
})

it.each([
  ['{ArrowRight}', 'Events', '/lists/events'],
  ['{ArrowLeft}', 'Units', '/lists/units'],
])('opens the next tab with %s on the tab row, and stays on the row', async (key, title, path) => {
  const user = userEvent.setup()
  const router = await open('/lists/people')
  await screen.findByRole('button', { name: /Wife/ })
  screen.getByRole('link', { name: 'People' }).focus()
  await user.keyboard(key)

  await waitFor(() => expect(router.state.location.pathname).toBe(path))
  await screen.findByRole('region', { name: title })
  await waitFor(() =>
    expect(screen.getByRole('link', { name: title }).matches(':focus')).toBe(true),
  )
})

it('keeps the keyboard on a tab that was clicked', async () => {
  const user = userEvent.setup()
  await open('/lists/people')
  await user.click(await screen.findByRole('link', { name: 'Tags' }))

  await screen.findByRole('region', { name: 'Tags' })
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Tags' }).matches(':focus')).toBe(true),
  )
})

it('starts on the current tab when the list is empty', async () => {
  stored.entries = []
  await open('/lists/shops')
  await screen.findByRole('region', { name: 'Shops' })
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Shops' }).matches(':focus')).toBe(true),
  )
})

// The app runs in StrictMode, which starts each pane twice while developing.
it('stays on the tab row after Right when the page mounts twice', async () => {
  const user = userEvent.setup()
  await open('/lists/people', StrictMode)
  await screen.findByRole('button', { name: /Wife/ })
  screen.getByRole('link', { name: 'People' }).focus()
  await user.keyboard('{ArrowRight}')

  await screen.findByRole('region', { name: 'Events' })
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Events' }).matches(':focus')).toBe(true),
  )
})

it('lands on the first row with a prefix key after a tab was opened in another window', async () => {
  const user = userEvent.setup()
  await open('/lists/people')
  await user.keyboard('{Meta>}')
  await user.click(await screen.findByRole('link', { name: 'Tags' }))
  await user.keyboard('{/Meta}{Control>}b{/Control}g')

  const tags = await screen.findByRole('region', { name: 'Tags' })
  await waitFor(() =>
    expect(within(tags).getByRole('button', { name: /Wife/ }).matches(':focus')).toBe(true),
  )
})

it('lands on the first row with a prefix key after the tab row and then an empty list', async () => {
  const user = userEvent.setup()
  await open('/lists/tags')
  await screen.findByRole('button', { name: /Wife/ })
  screen.getByRole('link', { name: 'Tags' }).focus()
  await user.keyboard('{ArrowRight}')
  await screen.findByRole('region', { name: 'Shops' })
  stored.entries = []
  await user.keyboard('{Control>}b{/Control}e')
  await screen.findByRole('region', { name: 'Events' })
  stored.entries = [{ id: 'gaya', name: 'Gaya', uses: 1 }]
  await user.keyboard('{Control>}b{/Control}o')

  const shops = await screen.findByRole('region', { name: 'Shops' })
  await waitFor(() =>
    expect(within(shops).getByRole('button', { name: /Gaya/ }).matches(':focus')).toBe(true),
  )
})

it('leaves Left and Right with Alt or Cmd to the browser', async () => {
  await open('/lists/people')
  const tab = await screen.findByRole('link', { name: 'People' })

  expect(fireEvent.keyDown(tab, { key: 'ArrowRight', altKey: true })).toBe(true)
  expect(fireEvent.keyDown(tab, { key: 'ArrowLeft', metaKey: true })).toBe(true)
})
