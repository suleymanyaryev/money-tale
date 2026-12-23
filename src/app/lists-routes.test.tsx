import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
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
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { latestOf?: string }) =>
    query.latestOf === undefined ? [{ id: 'wife', name: 'Wife', uses: 3 }] : [],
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

afterEach(cleanup)

const open = async (path: string) => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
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
