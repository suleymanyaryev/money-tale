import { cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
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
const archiveCategory = vi.hoisted(() => vi.fn<(id: string) => Promise<string[]>>())
const bringCategoryBack = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
vi.mock('@/db/categories', () => ({
  categoriesQuery: {},
  archiveCategory,
  bringCategoryBack,
  unarchiveCategories: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/categories'
  stored.categories = [
    { id: 'food', name: 'Food', kind: 'expense', parent_id: null, archived: 0 },
    { id: 'bread', name: 'Bread', kind: 'expense', parent_id: 'food', archived: 0 },
  ]
  archiveCategory.mockReset().mockResolvedValue(['food'])
  bringCategoryBack.mockReset().mockResolvedValue()
  useUndoStore.setState({ message: undefined })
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

const titles = () => allCommands(useCommandStore.getState().groups).map(({ title }) => title)

describe('archiving and bringing back the chosen category', () => {
  beforeEach(() => {
    stored.categories = [
      { id: 'food', name: 'Food', kind: 'expense', parent_id: null, archived: 0 },
      { id: 'bread', name: 'Bread', kind: 'expense', parent_id: 'food', archived: 0 },
      { id: 'old', name: 'Old', kind: 'expense', parent_id: null, archived: 1 },
      { id: 'old-child', name: 'Old child', kind: 'expense', parent_id: 'old', archived: 1 },
      { id: 'lone', name: 'Lone', kind: 'expense', parent_id: 'food', archived: 1 },
    ]
  })

  it('offers Archive, with no shortcut, for a category in the list', () => {
    useChosenCategory.setState({ chosen: 'bread' })
    renderHook(() => useCategoryCommands())
    expect(titles()).toContain('Archive category')
    expect(titles()).not.toContain('Bring category back')
    expect(find('Archive category')?.shortcut).toBeUndefined()
  })

  it('offers only Bring back for an archived category', () => {
    useChosenCategory.setState({ chosen: 'old' })
    renderHook(() => useCategoryCommands())
    expect(titles()).toContain('Bring category back')
    expect(titles()).not.toContain('Archive category')
  })

  it('offers Bring back for a child whose parent is active, but not whose parent is archived', () => {
    useChosenCategory.setState({ chosen: 'lone' })
    renderHook(() => useCategoryCommands())
    expect(titles()).toContain('Bring category back')

    cleanup()
    useChosenCategory.setState({ chosen: 'old-child' })
    renderHook(() => useCategoryCommands())
    expect(titles()).not.toContain('Bring category back')
  })

  it.each([undefined, 'new', 'gone'])(
    'offers neither while the chosen category is %s',
    (chosen) => {
      useChosenCategory.setState({ chosen })
      renderHook(() => useCategoryCommands())
      expect(titles()).not.toContain('Archive category')
      expect(titles()).not.toContain('Bring category back')
    },
  )

  it('offers neither on other pages', () => {
    route.pathname = '/settings'
    useChosenCategory.setState({ chosen: 'bread' })
    renderHook(() => useCategoryCommands())
    expect(titles()).not.toContain('Archive category')
  })

  it('archives the chosen category with an Undo message, and brings one back', async () => {
    useChosenCategory.setState({ chosen: 'food' })
    find('Archive category')?.run()
    await vi.waitFor(() => expect(archiveCategory).toHaveBeenCalledWith('food'))
    await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Category archived.'))

    useChosenCategory.setState({ chosen: 'old' })
    find('Bring category back')?.run()
    await vi.waitFor(() => expect(bringCategoryBack).toHaveBeenCalledWith('old'))
  })
})

const find = (title: string) => {
  renderHook(() => useCategoryCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}
