import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useItemCommands } from './commands'
import { useChosenItem } from './stores/chosen-item'
import { useMergeSelect } from './stores/merge-select'

const route = vi.hoisted(() => ({ pathname: '/items' }))
const stored = vi.hoisted(() => ({ items: [] as unknown[] }))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.items }))
const deleteItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({
  itemsQuery: {},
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
  deleteItem.mockReset().mockResolvedValue({ id: 'apple', name: 'Apple' })
  useUndoStore.setState({ message: undefined })
  useMergeSelect.setState({ itemId: undefined, focusRequest: 0 })
  useChosenItem.setState({ chosen: undefined })
})

const find = (title: string) => {
  renderHook(() => useItemCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}

it('opens the Merge into select of the chosen item with Merge item', () => {
  useChosenItem.setState({ chosen: 'apple' })
  const command = find('Merge item')
  expect(command?.shortcut).toBeUndefined()
  command?.run()
  expect(useMergeSelect.getState().itemId).toBe('apple')
})

it('deletes the chosen item with Delete item, and offers Undo', async () => {
  useChosenItem.setState({ chosen: 'apple' })
  find('Delete item')?.run()
  expect(deleteItem).toHaveBeenCalledWith('apple')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Item deleted.'))
})

it('offers neither Merge nor Delete for an item with children', () => {
  useChosenItem.setState({ chosen: 'cheese' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
})

it.each([undefined, 'gone'])('offers neither while the chosen item is %s', (chosen) => {
  useChosenItem.setState({ chosen })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
})

it('offers neither on other pages', () => {
  route.pathname = '/settings'
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeUndefined()
})

it('does not offer Merge when there is no other item to merge into', () => {
  stored.items = [{ id: 'apple', name: 'Apple', parentId: null }]
  useChosenItem.setState({ chosen: 'apple' })
  expect(find('Merge item')).toBeUndefined()
  expect(find('Delete item')).toBeDefined()
})
