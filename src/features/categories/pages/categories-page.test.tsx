import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/db/integrity'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useChosenCategory } from '../stores/chosen-category'
import type { CategoryRow } from '../logic/category-tree'
import { CategoriesPage } from './categories-page'

// The live query needs the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ categories: undefined as unknown[] | undefined }))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.categories }))
const saveCategory = vi.hoisted(() => vi.fn())
const archiveCategory = vi.hoisted(() => vi.fn<(id: string) => Promise<string[]>>())
const unarchiveCategories = vi.hoisted(() => vi.fn<(ids: string[]) => Promise<void>>())
const bringCategoryBack = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
vi.mock('@/db/categories', () => ({
  categoriesQuery: {},
  saveCategory,
  archiveCategory,
  unarchiveCategories,
  bringCategoryBack,
}))

const top = (id: string, name: string, color: CategoryRow['color'], extra = {}): CategoryRow => ({
  id,
  name,
  kind: 'expense',
  parent_id: null,
  icon: 'tag',
  color,
  archived: 0,
  ...extra,
})
const child = (id: string, name: string, parent: string, extra = {}): CategoryRow =>
  top(id, name, null, { parent_id: parent, ...extra })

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
  saveCategory.mockReset().mockResolvedValue({ id: 'saved', kind: 'expense' })
  archiveCategory.mockReset().mockResolvedValue(['food', 'bread'])
  unarchiveCategories.mockReset().mockResolvedValue()
  bringCategoryBack.mockReset().mockResolvedValue()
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
    expect(screen.getByText(/Press N to add one/)).toBeTruthy()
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
    await user.tab()
    await user.tab()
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
    expect(screen.getByText('Choose a category, or press N to add one.')).toBeTruthy()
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
    expect(screen.getByText('Choose a category, or press N to add one.')).toBeTruthy()
  })
})

const pane = () => screen.getByRole('region', { name: 'Category' })

const parentField = () => within(pane()).getByLabelText<HTMLSelectElement>('Parent')

describe('adding a category', () => {
  it("starts in a top-level category of the open tab's kind with the New button", async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('radio', { name: 'Income' }))
    await user.click(screen.getByRole('button', { name: /New/ }))

    expect(within(pane()).getByRole('heading', { name: 'New category' })).toBeTruthy()
    expect(parentField().value).toBe('')
    expect(within(pane()).getByRole('radio', { name: 'Income' })).toHaveProperty('checked', true)
    expect(within(pane()).getByLabelText('Name').matches(':focus')).toBe(true)
  })

  it('starts in the chosen category when that is a top-level one', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(parentField().value).toBe('home')
  })

  it('starts in the parent of the chosen category when that is a child', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(parentField().value).toBe('food')
    expect(within(pane()).getByText('Expense and the colour come from Food.')).toBeTruthy()
    expect(within(pane()).queryByRole('radio', { name: 'green' })).toBeNull()
  })

  it('offers the top level and the active parents of both kinds, grouped by kind', async () => {
    stored.categories = [...stored.categories!, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    const groups = within(parentField())
      .getAllByRole('group')
      .map((group) => [
        group.getAttribute('label'),
        within(group)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ])
    expect(groups).toEqual([
      ['Expense', ['Food', 'Home']],
      ['Income', ['Income']],
    ])
    expect(parentField().options[0]?.textContent).toBe('None (top level)')
  })

  it('shows the kind and the colour for a top-level category only', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: /New/ }))
    expect(within(pane()).getByRole('radio', { name: 'green' })).toBeTruthy()
    expect(within(pane()).getByRole('radio', { name: 'Expense' })).toBeTruthy()

    await user.selectOptions(parentField(), 'income')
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
    await user.selectOptions(parentField(), 'income')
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
    await useUndoStore.getState().message?.undo?.()
    expect(unarchiveCategories).toHaveBeenCalledWith(['food', 'bread'])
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

const options = () => [...parentField().options].map((option) => option.textContent)

describe('moving a category', () => {
  it('offers a child the top level and the active parents of its kind, in its own group', async () => {
    stored.categories = [...stored.categories!, top('old', 'Old', 'blue', { archived: 1 })]
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    expect(options()).toEqual(['None (top level)', 'Food', 'Home'])
    expect(parentField().value).toBe('food')
  })

  it('offers a childless top-level category the parents of its kind, never itself', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Home' }))
    expect(options()).toEqual(['None (top level)', 'Food'])
    expect(parentField().disabled).toBe(false)
  })

  it('saves the new parent of a child', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.selectOptions(parentField(), 'home')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))
    expect(saveCategory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'bread', parentId: 'home' }),
    )
  })

  it('shows the colour a child was shown in when it becomes top-level, and saves it', async () => {
    const user = userEvent.setup()
    render(<CategoriesPage />)
    await user.click(screen.getByRole('button', { name: 'Bread' }))
    await user.selectOptions(parentField(), '')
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
    const reason = within(pane()).getByText(/has categories under it/)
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
