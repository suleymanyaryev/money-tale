import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useCategoriesCommands } from '../commands'
import { useChosenCategory } from '../stores/chosen-category'
import type { CategoryRow } from '../logic/category-tree'
import { CategoriesPage } from './categories-page'
import { offered, pick, shownIn } from '@/shared/ui/test-pick'

// The live query needs the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  categories: undefined as unknown[] | undefined,
  uses: { hasTransactions: 0 },
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: () => stored.categories,
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && [stored.uses],
    isCurrent: true,
  }),
}))
const saveCategory = vi.hoisted(() => vi.fn())
const archiveCategory = vi.hoisted(() => vi.fn<(id: string) => Promise<string[]>>())
const unarchiveCategories = vi.hoisted(() => vi.fn<(ids: string[]) => Promise<void>>())
const bringCategoryBack = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const mergeCategory = vi.hoisted(() => vi.fn())
const deleteCategory = vi.hoisted(() => vi.fn())
const restoreCategory = vi.hoisted(() => vi.fn())
vi.mock('@/db/categories', () => ({
  categoriesQuery: {},
  categoryUsesQuery: () => ({}),
  saveCategory,
  archiveCategory,
  unarchiveCategories,
  bringCategoryBack,
  mergeCategory,
  deleteCategory,
  restoreCategory,
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => () => Promise.resolve(),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: '/categories' } }),
}))

/** A paragraph by its whole text, which a key label inside it splits. */
const paragraph = (text: string) =>
  screen.getByText((_, element) => element?.matches('p') === true && element.textContent === text)

const top = (id: string, name: string, color: CategoryRow['color'], extra = {}): CategoryRow => ({
  id,
  name,
  kind: 'expense',
  parentId: null,
  icon: 'tag',
  color,
  archived: 0,
  ...extra,
})
const child = (id: string, name: string, parent: string, extra = {}): CategoryRow =>
  top(id, name, null, { parentId: parent, ...extra })

const food = top('food', 'Food', 'green')
const home = top('home', 'Home', 'amber')
const salaryGroup = top('income', 'Income', 'teal', { kind: 'income' })

beforeEach(() => {
  stored.categories = [
    home,
    child('bread', 'Bread', 'food'),
    food,
    child('apples', 'Apples', 'food'),
    salaryGroup,
    child('salary', 'Salary', 'income', { kind: 'income' }),
  ]
  useChosenCategory.setState({ chosen: undefined, tab: 'expense', newParent: undefined })
  stored.uses = { hasTransactions: 0 }
  saveCategory.mockReset().mockResolvedValue({ id: 'saved', kind: 'expense' })
  archiveCategory.mockReset().mockResolvedValue(['food', 'bread'])
  unarchiveCategories.mockReset().mockResolvedValue()
  bringCategoryBack.mockReset().mockResolvedValue()
  mergeCategory.mockReset()
  deleteCategory.mockReset()
  restoreCategory.mockReset().mockResolvedValue(undefined)
  useUndoStore.setState({ message: undefined })
})
afterEach(cleanup)

/** The rows of the list, not the buttons around it. */
const rows = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)

describe('the tree', () => {
  it('shows nothing until the database has answered', () => {
    stored.categories = undefined
    const { container } = render(<CategoriesPage />)
    expect(container.textContent).toBe('')
  })

  it('opens on Expense, with each parent followed by its children, sorted by name', () => {
    render(<CategoriesPage />)
    expect(screen.getByRole('radio', { name: 'Expense' })).toHaveProperty('checked', true)
    expect(rows()).toEqual(['Food', 'Apples', 'Bread', 'Home'])
  })

  it('shows the tree of the other kind in the Income tab', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('radio', { name: 'Income' }))
    expect(rows()).toEqual(['Income', 'Salary'])
  })

  it('says the tab has no categories, and how to add one', () => {
    stored.categories = [food]
    useChosenCategory.setState({ tab: 'income' })
    render(<CategoriesPage />)
    expect(screen.getByText('No income categories yet')).toBeTruthy()
    expect(paragraph('Press Ctrl+B N to add one.')).toBeTruthy()
    expect(rows()).toEqual([])
  })

  it('hides the archived section when nothing is archived', () => {
    render(<CategoriesPage />)
    expect(screen.queryByText(/Archived/)).toBeNull()
  })

  it('folds the archived categories of the tab, with their count', () => {
    stored.categories = [
      food,
      child('bread', 'Bread', 'food', { archived: 1 }),
      child('apples', 'Apples', 'food', { archived: 1 }),
      top('old', 'Old income', 'teal', { kind: 'income', archived: 1 }),
    ]
    render(<CategoriesPage />)
    expect(screen.getByText('Archived (2)')).toBeTruthy()
    const folded = screen
      .getAllByRole('group')
      .find((group) => group instanceof HTMLDetailsElement)!
    expect(folded).toHaveProperty('open', false)
    expect(
      within(folded)
        .getAllByRole('button')
        .map((row) => row.textContent),
    ).toEqual(['Apples', 'Bread'])
  })
})

describe('the tabs', () => {
  it('are one Tab stop, and Left and Right change them', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    // The page opens on the first row, just after the tabs.
    await user.tab({ shift: true })
    expect(screen.getByRole('radio', { name: 'Expense' }).matches(':focus')).toBe(true)

    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Income' })).toHaveProperty('checked', true)
    expect(rows()).toEqual(['Income', 'Salary'])
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'Expense' })).toHaveProperty('checked', true)

    await user.tab()
    expect(screen.getByRole('button', { name: 'Food' }).matches(':focus')).toBe(true)
  })

  it('clear the chosen category when changed', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Food' }))
    expect(useChosenCategory.getState().chosen).toBe('food')

    const tabs = screen.getByRole('region', { name: 'Categories' })
    await user.click(within(tabs).getByRole('radio', { name: 'Income' }))
    expect(useChosenCategory.getState().chosen).toBeUndefined()
  })
})

describe('choosing', () => {
  it('chooses the row above or below with the arrow keys, across parents and children', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Food' }))

    await user.keyboard('{ArrowDown}')
    expect(useChosenCategory.getState().chosen).toBe('apples')
    expect(screen.getByRole('button', { name: 'Apples' }).matches(':focus')).toBe(true)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(useChosenCategory.getState().chosen).toBe('home')
    await user.keyboard('{ArrowDown}')
    expect(useChosenCategory.getState().chosen).toBe('home')
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(useChosenCategory.getState().chosen).toBe('apples')
  })

  it('says how to begin while nothing is chosen', () => {
    render(<CategoriesPage />)
    expect(paragraph('Choose a category, or press Ctrl+B N to add one.')).toBeTruthy()
  })

  it('shows the chosen category in the pane, in the colour of its group', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    const pane = screen.getByRole('region', { name: 'Category' })
    expect(within(pane).getByRole('heading', { name: 'Bread' })).toBeTruthy()
    expect(within(pane).getByLabelText('Name')).toHaveProperty('value', 'Bread')
    expect(within(pane).getByText('Expense and the colour come from Food.')).toBeTruthy()
    expect(screen.queryByText(/Choose a category/)).toBeNull()
  })

  it('shows an archived category in the pane as archived', async () => {
    stored.categories = [food, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByText('Archived (1)'))
    await user.click(screen.getByRole('button', { name: 'Old' }))
    expect(screen.getByText(/Archived\./)).toBeTruthy()
  })

  it('goes back to the list with the button for a phone', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    await user.click(screen.getByRole('button', { name: /Categories/ }))
    expect(useChosenCategory.getState().chosen).toBeUndefined()
  })

  it('forgets a category that was deleted in another tab', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    stored.categories = [food]
    rerender(<CategoriesPage />)
    expect(paragraph('Choose a category, or press Ctrl+B N to add one.')).toBeTruthy()
  })
})

const pane = () => screen.getByRole('region', { name: 'Category' })

const parentField = () => within(pane()).getByLabelText<HTMLButtonElement>('Parent')

describe('adding a category', () => {
  it("starts in a top-level category of the open tab's kind with the New button", async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('radio', { name: 'Income' }))
    await user.click(screen.getByRole('button', { name: /New/ }))

    expect(within(pane()).getByRole('heading', { name: 'New category' })).toBeTruthy()
    expect(shownIn(parentField())).toBe('None (top level)')
    expect(within(pane()).getByRole('radio', { name: 'Income' })).toHaveProperty('checked', true)
    expect(within(pane()).getByLabelText('Name').matches(':focus')).toBe(true)
  })

  it('starts in the chosen category when that is a top-level one', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(shownIn(parentField())).toBe('Home')
  })

  it('starts in the parent of the chosen category when that is a child', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(shownIn(parentField())).toBe('Food')
    expect(within(pane()).getByText('Expense and the colour come from Food.')).toBeTruthy()
    expect(within(pane()).queryByRole('radio', { name: 'green' })).toBeNull()
  })

  it('offers the top level and the active parents of both kinds, grouped by kind', async () => {
    stored.categories = [...stored.categories!, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    await user.click(parentField())
    const list = within(await screen.findByRole('listbox'))
    const groups = ['Expense', 'Income']
      .map((name) => list.getByRole('group', { name }))
      .map((group, at) => [
        ['Expense', 'Income'][at],
        within(group)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ])
    expect(groups).toEqual([
      ['Expense', ['Food', 'Home']],
      ['Income', ['Income']],
    ])
    expect(list.getAllByRole('option')[0]?.textContent).toBe('None (top level)')
  })

  it('shows the kind and the colour for a top-level category only', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(within(pane()).getByRole('radio', { name: 'green' })).toBeTruthy()
    expect(within(pane()).getByRole('radio', { name: 'Expense' })).toBeTruthy()

    await pick(user, parentField(), 'Income')
    expect(within(pane()).queryByRole('radio', { name: 'green' })).toBeNull()
    expect(within(pane()).queryByRole('radio', { name: 'Expense' })).toBeNull()
    expect(within(pane()).getByText('Income and the colour come from Income.')).toBeTruthy()
  })

  it('has an icon and a colour chosen already, so a name is enough', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    await user.type(within(pane()).getByLabelText('Name'), 'Pets{Enter}')
    expect(saveCategory).toHaveBeenCalledWith({
      name: 'Pets',
      parentId: null,
      kind: 'expense',
      icon: 'tag',
      color: 'slate',
      id: undefined,
    })
  })

  it('chooses the saved category and opens its tab', async () => {
    saveCategory.mockResolvedValue({ id: 'bonus', kind: 'income' })
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    await pick(user, parentField(), 'Income')
    await user.type(within(pane()).getByLabelText('Name'), 'Bonus{Enter}')

    await waitFor(() => expect(useChosenCategory.getState().chosen).toBe('bonus'))
    expect(useChosenCategory.getState().tab).toBe('income')
  })

  it('saves a change to an existing category under its id', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.type(within(pane()).getByLabelText('Name'), 's')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'bread', name: 'Breads', parentId: 'food' }),
    )
  })
})

describe('archiving and bringing back', () => {
  it('archives the chosen category from the pane, and Undo brings back what the archive changed', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Food' }))
    await user.click(within(pane()).getByRole('button', { name: 'Archive' }))

    expect(archiveCategory).toHaveBeenCalledWith('food')
    expect(useUndoStore.getState().message?.text).toBe('Category archived.')
    await useUndoStore.getState().message?.action?.()
    expect(unarchiveCategories).toHaveBeenCalledWith(['food', 'bread'])
  })

  it('says when the undo of an archive is refused, with the reason', async () => {
    unarchiveCategories.mockRejectedValue(new IntegrityError('“Food” is archived.'))
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Archive' }))
    await useUndoStore.getState().message?.action?.()

    expect(useUndoStore.getState().message?.text).toBe('Not undone. “Food” is archived.')
  })

  it('offers no Archive for a new category', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(within(pane()).queryByRole('button', { name: 'Archive' })).toBeNull()
  })

  it('shows an archived category with only its name and Bring back', async () => {
    stored.categories = [food, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByText('Archived (1)'))
    await user.click(screen.getByRole('button', { name: 'Old' }))

    expect(within(pane()).queryByLabelText('Name')).toBeNull()
    expect(within(pane()).queryByRole('button', { name: 'Archive' })).toBeNull()
    await user.click(within(pane()).getByRole('button', { name: 'Bring back' }))
    expect(bringCategoryBack).toHaveBeenCalledWith('old')
    expect(useUndoStore.getState().message?.text).toBe('Category brought back.')
  })

  it('says why a child of an archived parent is not brought back', async () => {
    stored.categories = [
      top('food', 'Food', 'green', { archived: 1 }),
      child('bread', 'Bread', 'food', { archived: 1 }),
    ]
    bringCategoryBack.mockRejectedValue(new IntegrityError('“Food” is archived. Bring it back.'))
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByText('Archived (2)'))
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Bring back' }))

    await waitFor(() =>
      expect(useUndoStore.getState().message?.text).toBe('“Food” is archived. Bring it back.'),
    )
  })
})

describe('moving a category', () => {
  it('offers a child the top level and the active parents of its kind, in its own group', async () => {
    stored.categories = [...stored.categories!, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    expect(await offered(user, parentField())).toEqual(['None (top level)', 'Food', 'Home'])
    expect(shownIn(parentField())).toBe('Food')
  })

  it('offers a childless top-level category the parents of its kind, never itself', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    expect(await offered(user, parentField())).toEqual(['None (top level)', 'Food'])
    expect(parentField().disabled).toBe(false)
  })

  it('saves the new parent of a child', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await pick(user, parentField(), 'Home')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'bread', parentId: 'home' }),
    )
  })

  it('shows the colour a child was shown in when it becomes top-level, and saves it', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await pick(user, parentField(), 'None (top level)')
    expect(within(pane()).getByRole('radio', { name: 'green' })).toHaveProperty('checked', true)
    expect(within(pane()).queryByRole('radio', { name: 'Expense' })).toBeNull()
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'bread', parentId: null, color: 'green' }),
    )
  })

  it('disables the parent field of a category with children and gives the reason', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Food' }))
    expect(parentField().disabled).toBe(true)
    const reason = within(pane()).getByText(/has categories under it, so it cannot go under/)
    expect(parentField().getAttribute('aria-describedby')).toBe(reason.id)
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'food', parentId: null }),
    )
  })

  it('counts an archived child as a child', async () => {
    stored.categories = [food, child('old', 'Old', 'food', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Food' }))
    expect(parentField().disabled).toBe(true)
  })

  it('lets a top-level category change its kind, and opens the tab it lands in', async () => {
    saveCategory.mockResolvedValue({ id: 'home', kind: 'income' })
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    await user.click(within(pane()).getByRole('radio', { name: 'Income' }))
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'home', kind: 'income' }),
    )
    await waitFor(() => expect(useChosenCategory.getState().tab).toBe('income'))
  })
})

const storedBread = () => stored.categories!.find((row) => (row as { id: string }).id === 'bread')

describe('deleting', () => {
  it('deletes the chosen category at once, shows the list again and offers Undo that puts the row back', async () => {
    deleteCategory.mockResolvedValue(storedBread())
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

    expect(deleteCategory).toHaveBeenCalledWith('bread')
    await waitFor(() => expect(useChosenCategory.getState().chosen).toBeUndefined())
    expect(useUndoStore.getState().message?.text).toBe('Category deleted.')
    await useUndoStore.getState().message?.action?.()
    expect(restoreCategory).toHaveBeenCalledWith(storedBread())
  })

  it('says at the bottom why, when the database refuses what this tab has not heard of', async () => {
    const reason = '“Bread” has transactions. Merge it into another category first.'
    deleteCategory.mockRejectedValue(new IntegrityError(reason))
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Delete' }))

    await waitFor(() =>
      expect(useUndoStore.getState().message).toEqual({ text: reason, action: undefined }),
    )
    expect(useChosenCategory.getState().chosen).toBe('bread')
  })

  it('has a live Delete once the last transaction is gone, without choosing the category again', async () => {
    stored.uses = { hasTransactions: 1 }
    const user = userEvent.setup()
    const { rerender } = render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    expect(within(pane()).getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', true)

    stored.uses = { hasTransactions: 0 }
    rerender(<CategoriesPage />)
    expect(within(pane()).getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', false)
    expect(within(pane()).queryByText(/Cannot be deleted/)).toBeNull()
  })

  it('keeps the key on the dimmed Delete of a used category, and prefix x does nothing', async () => {
    stored.uses = { hasTransactions: 1 }
    useChosenCategory.setState({ chosen: 'bread' })
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.keyboard('{Control>}b{/Control}')
    const button = screen.getByRole('button', { name: 'Delete' })
    expect(button).toHaveProperty('disabled', true)
    expect(button.textContent.trim()).toBe('Delete X')
    await user.keyboard('x')
    expect(deleteCategory).not.toHaveBeenCalled()
  })

  it('says it could not delete when something else fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    deleteCategory.mockRejectedValue(new Error('disk'))
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(useUndoStore.getState().message?.text).toBe('Could not delete the category.'),
    )
  })

  it('says when an undo is refused, with the reason', async () => {
    deleteCategory.mockResolvedValue(storedBread())
    restoreCategory.mockRejectedValue(
      new IntegrityError('Another category here already has this name.'),
    )
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(within(pane()).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(useUndoStore.getState().message?.action).toBeDefined())
    await useUndoStore.getState().message?.action?.()

    expect(useUndoStore.getState().message).toEqual({
      text: 'Not undone. Another category here already has this name.',
      action: undefined,
    })
  })
})

const merge = async (user: ReturnType<typeof userEvent.setup>, from: string, into: string) => {
  await user.click(screen.getByRole('button', { name: from }))
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  await pick(user, within(pane()).getByLabelText('Merge into'), into)
  await user.click(within(pane()).getByRole('button', { name: `Merge into ${into}` }))
}

describe('merging', () => {
  it('merges into the chosen category, chooses the kept one and offers Undo that puts the row back', async () => {
    const removed = { id: 'apples', name: 'Apples' }
    const move = { keptId: 'home', transactionIds: ['t1', 't2'] }
    mergeCategory.mockResolvedValue({ row: removed, move })
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await merge(user, 'Apples', 'Home')

    expect(mergeCategory).toHaveBeenCalledWith('apples', 'home')
    await waitFor(() => expect(useChosenCategory.getState().chosen).toBe('home'))
    expect(useUndoStore.getState().message?.text).toBe('“Apples” merged into “Home”.')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    await useUndoStore.getState().message?.action?.()
    expect(restoreCategory).toHaveBeenCalledWith(removed, move)
  })

  it('merges with the keyboard alone, and Enter does not save the form around it', async () => {
    mergeCategory.mockResolvedValue({
      row: { id: 'apples', name: 'Apples' },
      move: { keptId: 'home', transactionIds: [] },
    })
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Apples' }))
    within(pane()).getByRole('button', { name: 'Merge' }).focus()
    await user.keyboard('{Enter}hom{Enter}{Tab}{Enter}')

    expect(mergeCategory).toHaveBeenCalledWith('apples', 'home')
    expect(saveCategory).not.toHaveBeenCalled()
  })

  it('names a child by its parent in the select', async () => {
    mergeCategory.mockResolvedValue({
      row: { id: 'home', name: 'Home' },
      move: { keptId: 'bread', transactionIds: [] },
    })
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await merge(user, 'Home', 'Food / Bread')
    expect(mergeCategory).toHaveBeenCalledWith('home', 'bread')
  })

  it('says why a merge is refused and keeps the category chosen', async () => {
    mergeCategory.mockRejectedValue(
      new IntegrityError('“Food” has children. Move or merge its children first.'),
    )
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await merge(user, 'Food', 'Home')

    await waitFor(() =>
      expect(useUndoStore.getState().message?.text).toBe(
        '“Food” has children. Move or merge its children first.',
      ),
    )
    expect(useChosenCategory.getState().chosen).toBe('food')
  })
})

const mergeButton = () => within(pane()).getByRole('button', { name: 'Merge' })
const mergeField = () => within(pane()).queryByLabelText('Merge into')
const categoryRow = (name: string) => screen.getByRole('button', { name })

async function openOnBread() {
  const user = userEvent.setup()
  const view = render(<CategoriesPage />)
  await user.click(categoryRow('Bread'))
  await user.click(mergeButton())
  return { user, ...view }
}

describe('"Merge into"', () => {
  it('closes on Cancel and gives the focus to Merge', async () => {
    const { user } = await openOnBread()
    await user.click(within(pane()).getByRole('button', { name: 'Cancel' }))

    expect(mergeField()).toBeNull()
    expect(mergeButton().matches(':focus')).toBe(true)
  })

  it('is closed when another row is chosen, and the arrows stay in the list', async () => {
    const { user } = await openOnBread()
    await user.click(categoryRow('Home'))
    expect(mergeField()).toBeNull()

    await user.keyboard('{ArrowUp}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Bread')
    expect(mergeField()).toBeNull()
    expect(categoryRow('Bread').matches(':focus')).toBe(true)
  })

  it('is closed when the page is opened again, with the category still chosen', async () => {
    const { unmount } = await openOnBread()
    unmount()
    render(<CategoriesPage />)

    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Bread')
    expect(mergeField()).toBeNull()
  })

  it('is closed after the other kind is shown and the category is chosen again', async () => {
    const { user } = await openOnBread()
    await user.click(screen.getByRole('radio', { name: 'Income' }))
    await user.click(screen.getByRole('radio', { name: 'Expense' }))
    expect(useChosenCategory.getState().chosen).toBeUndefined()
    await user.click(categoryRow('Bread'))

    expect(mergeField()).toBeNull()
  })

  it('is closed after the category is archived and brought back in another tab', async () => {
    const { rerender } = await openOnBread()
    const before = stored.categories!
    stored.categories = [food, child('bread', 'Bread', 'food', { archived: 1 })]
    rerender(<CategoriesPage />)
    expect(within(pane()).queryByRole('button', { name: 'Merge' })).toBeNull()

    stored.categories = before
    rerender(<CategoriesPage />)
    expect(mergeButton()).toBeTruthy()
    expect(mergeField()).toBeNull()
    // The pane took no focus back.
    expect(hasFocus(document.body)).toBe(true)
  })
})

function WithCommands() {
  useCategoriesCommands()
  usePaneCommands()
  useShortcutListener('/categories')
  return <CategoriesPage />
}

const prefix = (user: ReturnType<typeof userEvent.setup>, key: string) =>
  user.keyboard(`{Control>}b{/Control}${key}`)
// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element
const nameField = () => within(pane()).getByLabelText('Name')
const badge = (number: string) => screen.getByText(number, { selector: '[data-pane] > span' })

describe('panes', () => {
  it('opens in the list on the first category, and moves into its form with Enter', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(hasFocus(screen.getByRole('button', { name: 'Food' }))).toBe(true)

    await user.keyboard('{ArrowDown}{Enter}')
    expect(useChosenCategory.getState().chosen).toBe('apples')
    expect(hasFocus(nameField())).toBe(true)
  })

  it('makes the list one Tab stop, which the arrows move through', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.tab()
    expect(hasFocus(screen.getByRole('button', { name: 'Apples' }))).toBe(false)
    await user.tab({ shift: true })
    expect(hasFocus(screen.getByRole('button', { name: 'Food' }))).toBe(true)
    await user.keyboard('{ArrowDown}')
    await user.tab()
    await user.tab({ shift: true })
    expect(hasFocus(screen.getByRole('button', { name: 'Apples' }))).toBe(true)
  })

  it('moves between the list and the form with prefix 1 and prefix 2', async () => {
    useChosenCategory.setState({ chosen: 'bread' })
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(hasFocus(screen.getByRole('button', { name: 'Bread' }))).toBe(true)

    await prefix(user, '2')
    expect(hasFocus(nameField())).toBe(true)
    await user.tab()
    await prefix(user, '{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Bread' }))).toBe(true)
    await prefix(user, '2')
    expect(hasFocus(parentField())).toBe(true)
  })

  it('shows pane 2 dimmed with no category chosen, where prefix 2 does nothing', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.keyboard('{Control>}b{/Control}')
    expect(badge('2').className).toContain('border-dashed')
    await user.keyboard('2')
    expect(hasFocus(screen.getByRole('button', { name: 'Food' }))).toBe(true)
  })

  it('shows the keys of the chosen category in the list and in the form', async () => {
    useChosenCategory.setState({ chosen: 'bread' })
    const user = userEvent.setup()
    render(<WithCommands />)

    for (const number of ['1', '2']) {
      await prefix(user, number)
      await user.keyboard('{Control>}b{/Control}')
      // The key stands in the text of its button, and is no part of its name.
      expect(
        ['Merge', 'Archive', 'Delete'].map((name) =>
          screen.getByRole('button', { name }).textContent.at(-1),
        ),
      ).toEqual(['M', 'A', 'X'])
      await user.keyboard('{Escape}')
    }
  })

  it('opens the form for a new category with prefix n, with the keyboard in it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await prefix(user, 'n')
    expect(screen.getByRole('heading', { name: 'New category' })).toBeTruthy()
    expect(hasFocus(nameField())).toBe(true)
  })

  it('keeps the keyboard in the form after adding a category', async () => {
    saveCategory.mockResolvedValue({ id: 'apples', kind: 'expense' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'n')
    await user.type(within(pane()).getByLabelText('Name'), 'Fruit{Enter}')

    expect(await screen.findByRole('heading', { name: 'Apples' })).toBeTruthy()
    expect(hasFocus(nameField())).toBe(true)
  })
})

const builtIn = () => screen.getByRole('region', { name: 'Built in' })

describe('the built-in categories', () => {
  beforeEach(() => {
    stored.categories = [
      ...stored.categories!,
      top('transfer', 'Transfer', 'slate', { kind: null, icon: 'repeat' }),
      top('commission', 'Commission', 'slate', { icon: 'percent' }),
      top('debt', 'Debt', 'indigo', { kind: null, icon: 'handshake' }),
      top('correction', 'Correction', 'slate', { kind: null, icon: 'coins' }),
    ]
  })

  it('stand in a group of their own, which offers nothing, and not among those of the user', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    const shown = within(builtIn())
      .getAllByRole('listitem')
      .map((item) => item.textContent)
    expect(shown).toEqual([
      'TransferMade by the app when you move money between wallets.',
      'CommissionThe fee of a transfer, or picked by you for a fee paid elsewhere.',
      'DebtMoney you lend to a person or borrow from one, typed with /debt.',
      'CorrectionMade by the app when you count a wallet and the amounts differ.',
    ])
    expect(within(builtIn()).queryByRole('button')).toBeNull()
    expect(rows()).toEqual(['Food', 'Apples', 'Bread', 'Home'])

    await user.click(within(builtIn()).getByText('Commission'))
    expect(useChosenCategory.getState().chosen).toBeUndefined()

    await user.click(screen.getByRole('radio', { name: 'Income' }))
    expect(rows()).toEqual(['Income', 'Salary'])
    expect(within(builtIn()).getAllByRole('listitem')).toHaveLength(4)
  })

  it('are never offered as a parent or as a side of a merge', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    await user.click(screen.getByRole('button', { name: 'Merge' }))
    const options = (label: string) => offered(user, screen.getByLabelText(label))
    expect(await options('Parent')).toEqual(['None (top level)', 'Food'])
    expect(await options('Merge into')).toEqual(['Food', 'Food / Apples', 'Food / Bread'])
  })

  it('leave a tab with no categories of the user empty', () => {
    stored.categories = [top('commission', 'Commission', 'slate')]
    render(<CategoriesPage />)
    expect(screen.getByText('No expense categories yet')).toBeTruthy()
  })
})
