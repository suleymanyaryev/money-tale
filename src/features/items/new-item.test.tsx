import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useShortcutListener } from '@/shared/commands/commands'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { useItemsCommands } from './commands'
import { ItemsPage } from './pages/items-page'
import { useChosenItem } from './stores/chosen-item'

const itemsQuery = vi.hoisted(() => ({}))
const stored = vi.hoisted(() => ({
  items: [{ id: 'a', name: 'Apple', parentId: null }],
  none: [] as never[],
}))
// As the real one: nothing until the database has answered.
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => {
    const [answered, setAnswered] = useState(false)
    useEffect(() => {
      const timer = setTimeout(() => setAnswered(true))
      return () => clearTimeout(timer)
    }, [])
    if (!answered) {
      return
    }
    return query === itemsQuery ? stored.items : stored.none
  },
  useLiveAnswer: () => ({}),
}))
vi.mock('@/db/items', () => ({ itemsQuery, itemUsesQuery: () => ({}) }))
vi.mock('@/db/products', () => ({ productsUsesQuery: {} }))
vi.mock('@/db/units', () => ({ unitsQuery: {} }))

beforeEach(() => useChosenItem.setState(useChosenItem.getInitialState()))
afterEach(cleanup)

function Root() {
  useItemsCommands()
  useShortcutListener('/')
  return (
    <>
      <Outlet />
      <CommandPalette />
    </>
  )
}

/** Stands for Transactions, which has a pane 2 of its own. */
function OtherPage() {
  return (
    <Panes entry={1}>
      {[1, 2].map((number) => (
        <Pane key={number} number={number} start={(pane) => pane.querySelector('input')!.focus()}>
          <input aria-label={`Pane ${number}`} />
        </Pane>
      ))}
    </Panes>
  )
}

it('opens Items from another page, with the empty form and the cursor in Name', async () => {
  const root = createRootRoute({ component: Root })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: '/', component: OtherPage }),
      createRoute({ getParentRoute: () => root, path: '/items', component: ItemsPage }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const user = userEvent.setup()
  render(<RouterProvider router={router} />)
  await user.click(await screen.findByRole('textbox', { name: 'Pane 1' }))

  await user.keyboard('{Control>}k{/Control}')
  await user.type(await screen.findByRole('combobox', { name: 'Search commands' }), 'new item')
  await user.keyboard('{Enter}')

  const name = await screen.findByRole('textbox', { name: 'Name' })
  expect(router.state.location.pathname).toBe('/items')
  // After the palette has closed and the page has started its panes.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
  await waitFor(() => expect(name.matches(':focus')).toBe(true))
})
