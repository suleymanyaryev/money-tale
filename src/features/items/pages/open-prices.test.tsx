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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useItemsCommands } from '../commands'
import { useChosenItem } from '../stores/chosen-item'
import { useFocusedProduct } from '../stores/focused-product'
import { ItemsPage } from './items-page'

const stored = vi.hoisted(() => {
  const product = (id: string, name: string) => ({
    id,
    name,
    itemId: 'cola',
    unitId: null,
    sizeQuantity: null,
    sizeUnitId: null,
    uses: 1,
  })
  return {
    items: [
      { id: 'apple', name: 'Apple', parentId: null },
      { id: 'cola', name: 'Cola', parentId: null },
    ],
    products: [product('coke', 'Coke'), product('pepsi', 'Pepsi')],
    units: [],
  }
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: ({ of }: { of: 'items' | 'products' | 'units' }) => stored[of],
  useLiveAnswer: () => ({ rows: undefined, isCurrent: true }),
}))
vi.mock('@/db/items', () => ({ itemsQuery: { of: 'items' }, itemUsesQuery: () => ({}) }))
vi.mock('@/db/products', () => ({ productsUsesQuery: { of: 'products' } }))
vi.mock('@/db/units', () => ({ unitsQuery: { of: 'units' } }))

beforeEach(() => {
  useCommandStore.setState({ paletteOpen: false })
  useChosenItem.setState({ chosen: 'cola' })
  useFocusedProduct.setState({ focused: undefined, rowForBack: undefined })
})
afterEach(cleanup)

async function open() {
  const Root = () => {
    useItemsCommands()
    useShortcutListener(router.state.location.pathname)
    return (
      <>
        <Outlet />
        <CommandPalette />
      </>
    )
  }
  const root = createRootRoute({ component: Root })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: '/items', component: ItemsPage }),
      createRoute({ getParentRoute: () => root, path: '/prices', component: () => 'Prices' }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/items'] }),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())
  return { user: userEvent.setup(), router }
}

type Page = Awaited<ReturnType<typeof open>>

const hasKeyboard = (element: Element) => element.matches(':focus')
const productName = () => screen.getByRole('textbox', { name: 'Name of Pepsi' })
const itemRow = () => screen.getByRole('button', { name: /^Cola/ })

async function openPrices(page: Page, search: object) {
  await page.user.keyboard('{Control>}b{/Control}h')
  await expectPrices(page, search)
}

async function expectPrices({ router }: Page, search: object) {
  await waitFor(() => expect(router.state.location.pathname).toBe('/prices'))
  expect(router.state.location.search).toEqual(search)
  expect(router.history).toHaveLength(2)
}

it('opens the prices of a product from its row, and Back comes to the row, once', async () => {
  const page = await open()
  await page.user.click(productName())
  await openPrices(page, { item: 'cola', product: 'pepsi' })
  act(() => page.router.history.back())
  await waitFor(() => expect(hasKeyboard(productName())).toBe(true))

  await page.user.click(itemRow())
  await openPrices(page, { item: 'cola' })
  act(() => page.router.history.back())
  await waitFor(() => expect(hasKeyboard(itemRow())).toBe(true))
})

it('starts in the list when Items is opened again, and in the row only when Back comes to it', async () => {
  const page = await open()
  await page.user.click(productName())
  await openPrices(page, { item: 'cola', product: 'pepsi' })
  await act(() => page.router.navigate({ to: '/items' }))
  await waitFor(() => expect(hasKeyboard(itemRow())).toBe(true))
  act(() => moveToPane(2))
  expect(hasKeyboard(screen.getByRole('textbox', { name: 'Name' }))).toBe(true)

  act(() => page.router.history.back())
  await waitFor(() => expect(page.router.state.location.pathname).toBe('/prices'))
  act(() => page.router.history.back())
  await waitFor(() => expect(hasKeyboard(productName())).toBe(true))
})

it('starts in the list when Back comes to the row of a product and another item is chosen', async () => {
  const page = await open()
  await page.user.click(productName())
  await openPrices(page, { item: 'cola', product: 'pepsi' })
  useChosenItem.setState({ chosen: 'apple' })
  act(() => page.router.history.back())
  await waitFor(() =>
    expect(hasKeyboard(screen.getByRole('button', { name: /^Apple/ }))).toBe(true),
  )
})

async function runPriceHistory({ user }: Page) {
  act(() => useCommandStore.getState().setPaletteOpen(true))
  await user.type(await screen.findByRole('combobox', { name: 'Search commands' }), 'price{Enter}')
}

describe('from the palette', () => {
  it('opens the prices of the product whose row it was opened in, and Back comes to the row', async () => {
    const page = await open()
    await page.user.click(productName())
    await runPriceHistory(page)
    await expectPrices(page, { item: 'cola', product: 'pepsi' })
    act(() => page.router.history.back())
    await waitFor(() => expect(hasKeyboard(productName())).toBe(true))
  })

  it('opens those of the item from elsewhere, also after a product had the keyboard', async () => {
    const page = await open()
    await page.user.click(productName())
    await page.user.click(itemRow())
    await runPriceHistory(page)
    await expectPrices(page, { item: 'cola' })
  })
})
