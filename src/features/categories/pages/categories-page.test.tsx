import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useChosenCategory } from '../stores/chosen-category'
import type { CategoryRow } from '../logic/category-tree'
import { CategoriesPage } from './categories-page'

// The live query needs the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ categories: undefined as unknown[] | undefined }))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.categories }))
vi.mock('@/db/categories', () => ({ categoriesQuery: {} }))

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
  useChosenCategory.setState({ chosen: undefined, tab: 'expense' })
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

    await user.click(screen.getByRole('radio', { name: 'Income' }))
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
    expect(within(pane).getByText('Expense, in Food')).toBeTruthy()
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
