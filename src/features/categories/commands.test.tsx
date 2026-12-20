import { cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { CategoryTabs } from './components/category-tabs'
import { useCategoryCommands } from './commands'
import { useChosenCategory } from './stores/chosen-category'
import { useMergeSelect } from './stores/merge-select'
import { useUndoStore } from '@/shared/undo/undo-store'

const route = vi.hoisted(() => ({ pathname: '/categories' }))
const stored = vi.hoisted(() => ({ categories: [] as unknown[] }))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.categories }))
const deleteCategory = vi.hoisted(() => vi.fn())
vi.mock('@/db/categories', () => ({
  categoriesQuery: {},
  deleteCategory,
  mergeCategory: vi.fn(),
  restoreCategory: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/categories'
  stored.categories = [
    { id: 'food', name: 'Food', kind: 'expense', parent_id: null, archived: 0 },
    { id: 'bread', name: 'Bread', kind: 'expense', parent_id: 'food', archived: 0 },
    { id: 'old', name: 'Old', kind: 'expense', parent_id: null, archived: 1 },
  ]
  deleteCategory.mockReset().mockResolvedValue({ id: 'bread', name: 'Bread' })
  useUndoStore.setState({ message: undefined })
  useMergeSelect.setState({ categoryId: undefined, focusRequest: 0 })
  useChosenCategory.setState({ tab: 'expense', chosen: undefined, newParent: undefined })
})

const newCategory = () => {
  renderHook(() => useCategoryCommands())
  return allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'New category',
  )
}

it('offers New category on the n key of the Categories page, which opens the empty form', () => {
  const command = newCategory()
  expect(command?.shortcut).toBe('n')
  expect(command?.shortcutPage).toBe('/categories')

  command?.run()
  expect(useChosenCategory.getState()).toMatchObject({ chosen: 'new', newParent: undefined })
})

it('starts the new category in the group of the chosen one', () => {
  useChosenCategory.setState({ chosen: 'bread' })
  newCategory()?.run()
  expect(useChosenCategory.getState()).toMatchObject({ chosen: 'new', newParent: 'food' })
})

it('keeps New category listed on other pages, where it does nothing', () => {
  route.pathname = '/settings'
  const command = newCategory()
  expect(command?.shortcut).toBe('n')
  command?.run()
  expect(useChosenCategory.getState().chosen).toBeUndefined()
})

function Page() {
  useCategoryCommands()
  useShortcutListener('/categories')
  return <CategoryTabs />
}

it('works while a tab has the focus', async () => {
  const user = userEvent.setup()
  render(<Page />)
  screen.getByRole('radio', { name: 'Expense' }).focus()
  await user.keyboard('n')
  expect(useChosenCategory.getState().chosen).toBe('new')
})

const find = (title: string) => {
  renderHook(() => useCategoryCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}

it('opens the Merge into select of the chosen category with Merge category', () => {
  useChosenCategory.setState({ chosen: 'bread' })
  find('Merge category')?.run()
  expect(useMergeSelect.getState().categoryId).toBe('bread')
})

it('deletes the chosen category with Delete category, and offers Undo', async () => {
  useChosenCategory.setState({ chosen: 'bread' })
  find('Delete category')?.run()
  expect(deleteCategory).toHaveBeenCalledWith('bread')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Category deleted.'))
})

it('does not offer Merge or Delete without a chosen, active category on the Categories page', () => {
  expect(find('Merge category')).toBeUndefined()
  expect(find('Delete category')).toBeUndefined()

  useChosenCategory.setState({ chosen: 'new' })
  expect(find('Delete category')).toBeUndefined()
  useChosenCategory.setState({ chosen: 'old' })
  expect(find('Merge category')).toBeUndefined()
  expect(find('Delete category')).toBeUndefined()

  useChosenCategory.setState({ chosen: 'bread' })
  route.pathname = '/settings'
  expect(find('Delete category')).toBeUndefined()
})
