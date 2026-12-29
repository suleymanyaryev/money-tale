import { cleanup, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMergeRequest } from '@/shared/panes/merge-request'
import { useUndoStore } from '@/shared/undo/undo-store'
import {
  allCommands,
  usableCommands,
  useCommandStore,
  useShortcutListener,
  prefixCommands,
} from '@/shared/commands/commands'
import { CategoryTabs } from './components/category-tabs'
import { useCategoriesCommands } from './commands'
import { useChosenCategory } from './stores/chosen-category'

const route = vi.hoisted(() => ({ pathname: '/categories' }))
const navigate = vi.hoisted(() => vi.fn())
const stored = vi.hoisted(() => ({
  categories: [] as unknown[] | undefined,
  uses: undefined as { hasTransactions: number } | undefined,
}))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => stored.categories,
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && stored.uses && [stored.uses],
    isCurrent: stored.uses !== undefined,
  }),
}))
const archiveCategory = vi.hoisted(() => vi.fn<(id: string) => Promise<string[]>>())
const bringCategoryBack = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const deleteCategory = vi.hoisted(() => vi.fn())
vi.mock('@/db/categories', () => ({
  categoriesQuery: {},
  categoryUsesQuery: () => ({}),
  archiveCategory,
  bringCategoryBack,
  unarchiveCategories: vi.fn(),
  deleteCategory,
  mergeCategory: vi.fn(),
  restoreCategory: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/categories'
  stored.categories = [
    { id: 'food', name: 'Food', kind: 'expense', parentId: null, archived: 0 },
    { id: 'bread', name: 'Bread', kind: 'expense', parentId: 'food', archived: 0 },
    { id: 'old', name: 'Old', kind: 'expense', parentId: null, archived: 1 },
  ]
  stored.uses = { hasTransactions: 0 }
  archiveCategory.mockReset().mockResolvedValue(['food'])
  bringCategoryBack.mockReset().mockResolvedValue()
  deleteCategory.mockReset().mockResolvedValue({ id: 'bread', name: 'Bread' })
  navigate.mockReset()
  useUndoStore.setState({ message: undefined })
  useMergeRequest.setState({ rowId: undefined, requests: 0 })
  useChosenCategory.setState({ tab: 'expense', chosen: undefined, newParent: undefined })
})

const newCategory = () => {
  renderHook(() => useCategoriesCommands())
  return allCommands(useCommandStore.getState().groups).find(
    ({ title }) => title === 'New category',
  )
}

it('offers New category on prefix n of the Categories page, which opens the empty form', () => {
  const command = newCategory()
  expect(command?.shortcut).toBe('prefix n')
  expect(command?.shortcutPage).toBe('/categories')

  command?.run()
  expect(useChosenCategory.getState()).toMatchObject({ chosen: 'new', newParent: undefined })
})

it('starts the new category in the group of the chosen one', () => {
  useChosenCategory.setState({ chosen: 'bread' })
  newCategory()?.run()
  expect(useChosenCategory.getState()).toMatchObject({ chosen: 'new', newParent: 'food' })
})

it('takes the user to the Categories page with the empty form when run from another page', () => {
  route.pathname = '/settings'
  const command = newCategory()
  expect(command?.shortcut).toBe('prefix n')
  command?.run()
  expect(navigate).toHaveBeenCalledWith({ to: '/categories' })
  expect(useChosenCategory.getState().chosen).toBe('new')
})

it('does not offer New category until the categories have loaded', () => {
  stored.categories = undefined
  renderHook(() => useCategoriesCommands())
  expect(titles()).not.toContain('New category')
  cleanup()

  stored.categories = []
  renderHook(() => useCategoriesCommands())
  expect(titles()).toContain('New category')
})

function Page() {
  useCategoriesCommands()
  useShortcutListener('/categories')
  return <CategoryTabs />
}

it('works while a tab has the focus', async () => {
  const user = userEvent.setup()
  render(<Page />)
  screen.getByRole('radio', { name: 'Expense' }).focus()
  await user.keyboard('{Control>}b{/Control}n')
  expect(useChosenCategory.getState().chosen).toBe('new')
})

/** The keys after the prefix there, which alone go by the active pane. */
const keysIn = (pane: string | undefined) =>
  prefixCommands(useCommandStore.getState().groups, '/categories', pane).map(({ title }) => title)

const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

describe('archiving and bringing back the chosen category', () => {
  beforeEach(() => {
    stored.categories = [
      { id: 'food', name: 'Food', kind: 'expense', parentId: null, archived: 0 },
      { id: 'bread', name: 'Bread', kind: 'expense', parentId: 'food', archived: 0 },
      { id: 'old', name: 'Old', kind: 'expense', parentId: null, archived: 1 },
      { id: 'old-child', name: 'Old child', kind: 'expense', parentId: 'old', archived: 1 },
      { id: 'lone', name: 'Lone', kind: 'expense', parentId: 'food', archived: 1 },
    ]
  })

  it('offers Archive on prefix a for a category in the list', () => {
    useChosenCategory.setState({ chosen: 'bread' })
    renderHook(() => useCategoriesCommands())
    expect(titles()).toContain('Archive category')
    expect(titles()).not.toContain('Bring category back')
    expect(find('Archive category')).toMatchObject({
      shortcut: 'prefix a',
      shortcutPage: '/categories',
    })
  })

  it('offers only Bring back for an archived category', () => {
    useChosenCategory.setState({ chosen: 'old' })
    renderHook(() => useCategoriesCommands())
    expect(titles()).toContain('Bring category back')
    expect(titles()).not.toContain('Archive category')
  })

  it('offers Bring back for a child whose parent is active, but not whose parent is archived', () => {
    useChosenCategory.setState({ chosen: 'lone' })
    renderHook(() => useCategoriesCommands())
    expect(titles()).toContain('Bring category back')

    cleanup()
    useChosenCategory.setState({ chosen: 'old-child' })
    renderHook(() => useCategoriesCommands())
    expect(titles()).not.toContain('Bring category back')
  })

  it.each([undefined, 'new', 'gone'])(
    'offers neither while the chosen category is %s',
    (chosen) => {
      useChosenCategory.setState({ chosen })
      renderHook(() => useCategoriesCommands())
      expect(titles()).not.toContain('Archive category')
      expect(titles()).not.toContain('Bring category back')
    },
  )

  it('offers neither on other pages', () => {
    route.pathname = '/settings'
    useChosenCategory.setState({ chosen: 'bread' })
    renderHook(() => useCategoriesCommands())
    expect(titles()).not.toContain('Archive category')
  })

  it.each([
    ['bread', ['Merge category', 'Archive category', 'Delete category']],
    ['old', ['Bring category back']],
  ])('has the keys of the category %s in the list and in the form alone', (chosen, keys) => {
    useChosenCategory.setState({ chosen })
    renderHook(() => useCategoriesCommands())
    for (const pane of ['list', 'form']) {
      expect(keysIn(pane)).toEqual(expect.arrayContaining(['New category', ...keys]))
    }
    expect(keysIn('other')).toContain('New category')
    for (const key of keys) {
      expect(keysIn('other')).not.toContain(key)
    }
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
  renderHook(() => useCategoriesCommands())
  return usableCommands(useCommandStore.getState().groups).find(
    (command) => command.title === title,
  )
}

it('opens the Merge into select of the chosen category with Merge category', () => {
  useChosenCategory.setState({ chosen: 'bread' })
  const command = find('Merge category')
  expect(command).toMatchObject({ shortcut: 'prefix m', shortcutPage: '/categories' })
  command?.run()
  expect(useMergeRequest.getState().rowId).toBe('bread')
})

it('deletes the chosen category with Delete category, and offers Undo', async () => {
  useChosenCategory.setState({ chosen: 'bread' })
  const command = find('Delete category')
  expect(command).toMatchObject({ shortcut: 'prefix x', shortcutPage: '/categories' })
  command?.run()
  expect(deleteCategory).toHaveBeenCalledWith('bread')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Category deleted.'))
})

it.each([
  ['with transactions', { hasTransactions: 1 }],
  ['whose uses are not known yet', undefined],
])('does not offer Delete for a category %s, but still Merge', (_, uses) => {
  stored.uses = uses
  useChosenCategory.setState({ chosen: 'bread' })
  expect(find('Delete category')).toBeUndefined()
  expect(find('Merge category')).toBeDefined()
})

it('offers Archive but not Merge or Delete for a category with children', () => {
  useChosenCategory.setState({ chosen: 'food' })
  expect(find('Archive category')).toBeDefined()
  expect(find('Merge category')).toBeUndefined()
  expect(find('Delete category')).toBeUndefined()
})

it('does not offer Merge when no active category of the same kind is left to merge into', () => {
  stored.categories = [
    { id: 'solo', name: 'Solo', kind: 'expense', parentId: null, archived: 0 },
    { id: 'old', name: 'Old', kind: 'expense', parentId: null, archived: 1 },
    { id: 'pay', name: 'Pay', kind: 'income', parentId: null, archived: 0 },
    { id: 'commission', name: 'Commission', kind: 'expense', parentId: null, archived: 0 },
  ]
  useChosenCategory.setState({ chosen: 'solo' })
  expect(find('Merge category')).toBeUndefined()
  expect(find('Delete category')).toBeDefined()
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

it('lists every key of the page on other pages too', () => {
  route.pathname = '/settings'
  renderHook(() => useCategoriesCommands())
  const keys = allCommands(useCommandStore.getState().groups).map(({ shortcut }) => shortcut)
  expect(keys).toEqual(['n', '[', ']', 'h', 'm', 'a', 'a', 'x'].map((key) => `prefix ${key}`))
})

it('steps through Expense and Income with prefix [ and ], around both ends', async () => {
  const user = userEvent.setup()
  render(<Page />)
  useChosenCategory.setState({ chosen: 'food' })
  await user.keyboard('{Control>}b{/Control}[[')
  expect(useChosenCategory.getState()).toMatchObject({ tab: 'income', chosen: undefined })
  await user.keyboard('{Control>}b{/Control}[[')
  expect(useChosenCategory.getState().tab).toBe('expense')
  await user.keyboard('{Control>}b{/Control}]')
  expect(useChosenCategory.getState().tab).toBe('income')
})

it('shows and hides the archived categories only where the open tab has some', () => {
  const title = 'Show or hide the archived categories'
  expect(find(title)).toMatchObject({ shortcut: 'prefix h', shortcutPage: '/categories' })
  cleanup()
  useChosenCategory.setState({ tab: 'income' })
  expect(find(title)).toBeUndefined()
})
