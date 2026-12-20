import { cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { CategoryTabs } from './components/category-tabs'
import { useCategoryCommands } from './commands'
import { useChosenCategory } from './stores/chosen-category'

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
vi.mock('@/db/categories', () => ({ categoriesQuery: {} }))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/categories'
  stored.categories = [
    { id: 'food', name: 'Food', kind: 'expense', parent_id: null, archived: 0 },
    { id: 'bread', name: 'Bread', kind: 'expense', parent_id: 'food', archived: 0 },
  ]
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
