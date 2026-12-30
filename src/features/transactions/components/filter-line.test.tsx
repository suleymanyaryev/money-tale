import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useNavigate,
  useSearch,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { testDb } from '@/db/test-db'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { useFilterLine } from '../hooks/use-filter-line'
import { filterParams, readSearch } from '../logic/filter-params'
import { addFilters } from '../logic/filters'
import { goToTransaction } from '../utils/go-to-transaction'
import { FilterLine } from './filter-line'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})

const lists = {
  category: [{ id: 'taxi', name: 'Taxi', kind: 'expense' as const, parentId: null }],
  item: [{ id: 'potato', name: 'Potato' }],
  person: [],
  tag: [{ id: 'home-ag', name: 'home-ag' }],
  event: [],
  shop: [],
  wallet: [],
}

/** Whether the lists of names have answered. */
const useRead = create(() => ({ areListsRead: true }))

const ride = { id: 'ride', date: '2026-10-05', walletId: 'cash' }

/** Another page than Transactions, with something of its own in its address. */
function OtherPage() {
  const params: Record<string, unknown> & { shows?: string } = useSearch({ strict: false })
  const { shows } = params
  const navigate = useNavigate()
  const { areListsRead } = useRead()
  // The types know only the routes of the app.
  const go = (filters: object, replace: boolean) =>
    navigate({ to: '.', search: { shows, ...filters } as never, replace })
  const { line, applied } = useFilterLine({
    params,
    apply: (filters) => go(filters, true),
    lists: areListsRead ? lists : { ...lists, category: [], item: [], tag: [] },
    areListsRead,
    leftOut: ['from', 'to'],
  })
  const addPotato = () =>
    go(filterParams(addFilters(line.filters, [{ field: 'item', value: 'potato' }])), false)
  return (
    <Panes entry={1}>
      <Pane number={1} name="list" start={() => undefined}>
        <FilterLine {...line} toList={() => document.querySelector<HTMLElement>('main')?.focus()} />
        <main tabIndex={-1}>
          {applied.map(({ field, value }) => `${field} ${value}`).join(', ')}
        </main>
        <button type="button" onClick={() => void addPotato()}>
          Only potatoes
        </button>
        <button type="button" onClick={() => void goToTransaction(navigate, ride)}>
          Taxi ride
        </button>
      </Pane>
    </Panes>
  )
}

beforeEach(() => {
  useRead.setState({ areListsRead: true })
  testDb()
})
afterEach(cleanup)

async function open(path: string) {
  const root = createRootRoute({ component: Outlet })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: '/', component: () => 'Transactions' }),
      createRoute({
        getParentRoute: () => root,
        path: '/other',
        validateSearch: (params: Record<string, unknown>) => ({
          shows: params['shows'],
          ...readSearch(params, ['from', 'to']),
        }),
        component: OtherPage,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())
  return { user: userEvent.setup(), router }
}

const line = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Search' })
const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove / }).map(({ textContent }) => textContent)
const applied = () => screen.getByRole('main').textContent

it('reads its filters from the address of the page that shows it, without those left out', async () => {
  await open('/other?shows=food&from=2026-10&to=2026-11&category=taxi')
  expect(chips()).toEqual(['/Taxi'])
  expect(applied()).toBe('category taxi')
})

it('puts a typed filter in that address, in the place of its history entry', async () => {
  const { user, router } = await open('/other?shows=food')
  await user.type(line(), '/taxi ')
  expect(chips()).toEqual(['/Taxi'])
  await waitFor(() =>
    expect(router.state.location).toMatchObject({
      pathname: '/other',
      search: { shows: 'food', category: ['taxi'] },
    }),
  )
  expect(router.history).toHaveLength(1)
})

it('takes the chosen suggestion, and applies text while it is typed', async () => {
  const { user } = await open('/other')
  await user.type(line(), '#ho{Enter}')
  expect(chips()).toEqual(['#home-ag'])
  await user.type(line(), 'door')
  expect(applied()).toBe('tag home-ag, text door')
  expect(chips()).toEqual(['#home-ag'])
})

it('refuses a typed date, and goes to the list of the page on Enter once all is read', async () => {
  const { user } = await open('/other')
  await user.type(line(), 'from:2026-10{Enter}')
  expect(screen.getByRole('status').textContent).toBe('“from:” is not a filter.')
  expect(line().matches(':focus')).toBe(true)
  await user.clear(line())
  await user.type(line(), 'door{Enter}')
  expect(chips()).toEqual(['“door”'])
  expect(screen.getByRole('main').matches(':focus')).toBe(true)
})

it('calls no name unknown until the lists are read, and keeps the word', async () => {
  useRead.setState({ areListsRead: false })
  const { user } = await open('/other')
  await user.type(line(), '/taxi {Enter}')
  expect(screen.queryByRole('status')).toBeNull()
  expect(line().matches('[aria-invalid]')).toBe(false)
  expect(line().value).toBe('/taxi')
  act(() => useRead.setState({ areListsRead: true }))
  expect(screen.queryByRole('status')).toBeNull()
  await user.keyboard('{Enter}')
  expect(chips()).toEqual(['/Taxi'])
})

it('says that a name is unknown once the lists are read', async () => {
  useRead.setState({ areListsRead: false })
  const { user } = await open('/other')
  await user.type(line(), '/taksi from:2026-10 ')
  // This one needs no list.
  expect(screen.getByRole('status').textContent).toBe('“from:” is not a filter.')
  act(() => useRead.setState({ areListsRead: true }))
  expect(screen.getByRole('status').textContent).toBe('No category “taksi”.')
})

it('removes a chip by keyboard, and leaves the line for the list on Escape', async () => {
  const { user } = await open('/other?category=taxi&tag=home-ag')
  await user.click(line())
  await user.keyboard('{ArrowLeft}{Backspace}')
  expect(chips()).toEqual(['/Taxi'])
  await user.click(line())
  await user.keyboard('{Escape}')
  expect(screen.getByRole('main').matches(':focus')).toBe(true)
})

it('has no advanced search, which is of the Transactions page', async () => {
  await open('/other')
  expect(screen.queryByRole('button', { name: 'Advanced search' })).toBeNull()
})

it('shows a filter that the page adds itself, and the ones before it on Back', async () => {
  const { user, router } = await open('/other?category=taxi')
  await user.click(screen.getByRole('button', { name: 'Only potatoes' }))
  await waitFor(() => expect(chips()).toEqual(['/Taxi', 'item:Potato']))
  await act(async () => {
    router.history.back()
    await Promise.resolve()
  })
  await waitFor(() => expect(chips()).toEqual(['/Taxi']))
})

it('leaves its filters behind when it goes to a transaction, and has them again on Back', async () => {
  const { user, router } = await open('/other?category=taxi')
  await user.type(line(), 'half')
  await user.click(screen.getByRole('button', { name: 'Taxi ride' }))
  await screen.findByText('Transactions')
  expect(router.state.location).toMatchObject({ pathname: '/', search: {} })
  act(() => router.history.back())
  await waitFor(() => expect(chips()).toEqual(['/Taxi']))
  expect(line().value).toBe('')
})
