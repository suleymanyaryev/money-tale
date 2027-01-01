import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  allCommands,
  usableCommands,
  useCommandStore,
  prefixCommands,
} from '@/shared/commands/commands'
import { useMergeRequest } from '@/shared/panes/merge-request'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useItemsCommands } from './commands'
import { useChosenItem } from './stores/chosen-item'
import { useFocusedProduct } from './stores/focused-product'

const route = vi.hoisted(() => ({ pathname: '/items' }))
const navigate = vi.hoisted(() => vi.fn())
const stored = vi.hoisted(() => ({
  items: [] as unknown[] | undefined,
  uses: undefined as { hasTransactions: number; hasProducts: number } | undefined,
}))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string; state: object } }) => unknown
  }) => select({ location: { pathname: route.pathname, state: { __TSR_key: 'entry' } } }),
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => stored.items,
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && stored.uses && [stored.uses],
    isCurrent: stored.uses !== undefined,
  }),
}))
const deleteItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({
  itemsQuery: {},
  itemUsesQuery: () => ({}),
  deleteItem,
  mergeItem: vi.fn(),
  restoreItem: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/items'
  stored.items = [
    { id: 'cheese', name: 'Cheese', parentId: null },
    { id: 'labneh', name: 'Labneh', parentId: 'cheese' },
    { id: 'apple', name: 'Apple', parentId: null },
  ]
  stored.uses = { hasTransactions: 0, hasProducts: 0 }
  navigate.mockReset()
  deleteItem.mockReset().mockResolvedValue({ id: 'apple', name: 'Apple' })
  useUndoStore.setState({ message: undefined })
  useMergeRequest.setState({ rowId: undefined, requests: 0 })
  useChosenItem.setState(useChosenItem.getInitialState())
  useFocusedProduct.setState({ focused: undefined })
})

const find = (title: string) => {
  renderHook(() => useItemsCommands())
  return usableCommands(useCommandStore.getState().groups).find(
    (command) => command.title === title,
  )
}

it('asks for "Merge into" of the chosen item with Merge item', () => {
  useChosenItem.setState({ chosen: 'apple' })
  const command = find('Merge item')
  expect(command).toMatchObject({ shortcut: 'prefix m', shortcutPage: '/items' })
  command?.run()
  expect(useMergeRequest.getState().rowId).toBe('apple')
})

it('deletes the chosen item with Delete item, and offers Undo', async () => {
  useChosenItem.setState({ chosen: 'apple' })
  const command = find('Delete item')
  expect(command).toMatchObject({ shortcut: 'prefix x', shortcutPage: '/items' })
  command?.run()
  expect(deleteItem).toHaveBeenCalledWith('apple')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Item deleted.'))
})

it.each(['/items', '/settings'])(
  'offers New item on %s, also before the items load',
  (pathname) => {
    route.pathname = pathname
    stored.items = undefined
    const command = find('New item')
    expect(command).toMatchObject({ shortcut: 'prefix n', shortcutPage: '/items' })
    command?.run()
    expect(useChosenItem.getState().chosen).toBe('new')
  },
)

/** The keys after the prefix there, which alone go by the active pane. */
const keysIn = (pane: string | undefined) =>
  prefixCommands(useCommandStore.getState().groups, '/items', pane).map(({ title }) => title)

it('has Merge, Delete and New product as keys of the list and of the form alone', () => {
  useChosenItem.setState({ chosen: 'apple' })
  renderHook(() => useItemsCommands())
  expect(keysIn('list')).toEqual([
    'New item',
    'Price history',
    'Merge item',
    'Delete item',
    'New product',
  ])
  expect(keysIn('form')).toEqual([
    'New item',
    'Price history',
    'Merge item',
    'Delete item',
    'New product',
  ])
  expect(keysIn(undefined)).toEqual(['New item', 'Price history'])
})

it.each([
  ['', undefined],
  [', narrowed to the product whose row has the keyboard', 'cider'],
])('opens the prices of the chosen item with Price history%s', (_, focused) => {
  useChosenItem.setState({ chosen: 'apple' })
  useFocusedProduct.setState({ focused })
  const command = find('Price history')
  expect(command).toMatchObject({ shortcut: 'prefix h', shortcutPage: '/items' })
  command?.run()
  expect(navigate.mock.calls).toStrictEqual([
    [{ to: '/prices', search: { item: 'apple', product: focused } }],
  ])
})

it('opens the prices of a child item itself, and not of its parent', () => {
  useChosenItem.setState({ chosen: 'labneh' })
  find('Price history')?.run()
  expect(navigate.mock.calls[0]![0]).toMatchObject({ search: { item: 'labneh' } })
})

it('offers Price history for a parent too', () => {
  useChosenItem.setState({ chosen: 'cheese' })
  find('Price history')?.run()
  expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: '/prices', search: { item: 'cheese' } })
})

it.each([undefined, 'gone'])('has no Price history while the chosen item is %s', (chosen) => {
  useChosenItem.setState({ chosen })
  expect(find('Price history')).toBeUndefined()
})

it('has no Price history on other pages', () => {
  route.pathname = '/prices'
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Price history')).toBeUndefined()
})

it.each([
  ['with transactions', { hasTransactions: 1, hasProducts: 0 }],
  ['with products', { hasTransactions: 0, hasProducts: 1 }],
  ['whose uses are not known yet', undefined],
])('does not offer Delete for an item %s, but still Merge', (_, uses) => {
  stored.uses = uses
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Delete item')).toBeUndefined()
  expect(find('Merge item')).toBeDefined()
})

it('offers neither Merge nor Delete for an item with children', () => {
  useChosenItem.setState({ chosen: 'cheese' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
})

it.each([undefined, 'gone', 'new'])('offers none while the chosen item is %s', (chosen) => {
  useChosenItem.setState({ chosen })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
  expect(find('New product')).toBeUndefined()
})

it('offers none on other pages', () => {
  route.pathname = '/settings'
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
  expect(find('New product')).toBeUndefined()
})

it('does not offer Merge when there is no other item to merge into', () => {
  stored.items = [{ id: 'apple', name: 'Apple', parentId: null }]
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeDefined()
})

it('offers neither while the keyboard is in the row of a product, which has the keys then', () => {
  useChosenItem.setState({ chosen: 'apple' })
  useFocusedProduct.setState({ focused: 'cider' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
})

it('lists every key of the page, whatever is chosen', () => {
  renderHook(() => useItemsCommands())
  const keys = allCommands(useCommandStore.getState().groups).map(({ shortcut }) => shortcut)
  expect(keys).toEqual([
    'prefix n',
    'prefix h',
    'prefix m',
    'prefix x',
    'prefix p',
    'prefix m',
    'prefix x',
    'prefix v',
  ])
})
