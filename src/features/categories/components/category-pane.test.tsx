import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/db/integrity'
import type { CategoryRow, TreeRow } from '../logic/category-tree'
import { CategoryPane } from './category-pane'

afterEach(cleanup)

const food: TreeRow = {
  id: 'food',
  name: 'Food',
  kind: 'expense',
  parent_id: null,
  icon: 'utensils',
  color: 'green',
  archived: 0,
}
const bread: TreeRow = {
  ...food,
  id: 'bread',
  name: 'Bread',
  parent_id: 'food',
  icon: 'croissant',
  color: 'green',
}
const categories: CategoryRow[] = [food, { ...bread, color: null }]

const pane = (category: TreeRow | undefined, onSave = vi.fn().mockResolvedValue(null)) => (
  <CategoryPane category={category} categories={categories} kind="expense" onSave={onSave} />
)

const nameField = () => screen.getByLabelText<HTMLInputElement>('Name')

describe('a category form that is refused', () => {
  it('shows an empty name at the name field, linked to it, and drops it when the user types', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(pane(undefined, onSave))
    await user.click(screen.getByRole('button', { name: 'Add category' }))

    const reason = screen.getByText('Type a name.')
    expect(nameField().getAttribute('aria-describedby')).toBe(reason.id)
    expect(nameField().getAttribute('aria-invalid')).toBe('true')
    expect(onSave).not.toHaveBeenCalled()

    await user.type(nameField(), 'P')
    expect(screen.queryByText('Type a name.')).toBeNull()
  })

  it('shows a used name at the name field with the reason from the database code', async () => {
    const onSave = vi
      .fn()
      .mockRejectedValue(new NameTakenError('An archived category here has it.'))
    const user = userEvent.setup()
    render(pane(undefined, onSave))
    await user.type(nameField(), 'Food{Enter}')

    const reason = await screen.findByText('An archived category here has it.')
    expect(nameField().getAttribute('aria-describedby')).toBe(reason.id)
  })

  it('shows another refusal under the form', async () => {
    const onSave = vi.fn().mockRejectedValue(new IntegrityError('This no longer exists.'))
    const user = userEvent.setup()
    render(pane(undefined, onSave))
    await user.type(nameField(), 'Pets{Enter}')
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'This no longer exists.')
  })

  it('says the category could not be saved when something else fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onSave = vi.fn().mockRejectedValue(new Error('disk'))
    const user = userEvent.setup()
    render(pane(undefined, onSave))
    await user.type(nameField(), 'Pets{Enter}')
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'The category could not be saved. Try again.',
    )
  })
})

describe('the icon and colour pickers', () => {
  it('are radio groups, with a name for each choice, that the arrow keys move through', async () => {
    const user = userEvent.setup()
    render(pane(food))
    expect(screen.getByRole('radio', { name: 'green' })).toHaveProperty('checked', true)
    expect(screen.getByRole('radio', { name: 'utensils' })).toHaveProperty('checked', true)

    screen.getByRole('radio', { name: 'green' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'teal' })).toHaveProperty('checked', true)
  })

  it('saves the chosen icon and colour', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    const user = userEvent.setup()
    render(pane(food, onSave))
    await user.click(screen.getByRole('radio', { name: 'red' }))
    await user.click(screen.getByRole('radio', { name: 'apple' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ icon: 'apple', color: 'red', name: 'Food' }),
    )
  })

  it('filters the icons by what is typed in the search, and Enter there does not save', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(pane(food, onSave))
    await user.type(screen.getByRole('searchbox', { name: 'Search icons' }), 'haircut{Enter}')
    expect(screen.getByRole('radio', { name: 'scissors' })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: 'utensils' })).toBeNull()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('says when no icon fits the search', async () => {
    const user = userEvent.setup()
    render(pane(food))
    await user.type(screen.getByRole('searchbox', { name: 'Search icons' }), 'zzzz')
    expect(screen.getByText('No icon for that.')).toBeTruthy()
  })
})

describe('a category changed in another tab while its pane is open', () => {
  it('shows the new name and colour in fields that were not edited', () => {
    const { rerender } = render(pane(food))
    rerender(pane({ ...food, name: 'Groceries', color: 'blue' }))
    expect(nameField().value).toBe('Groceries')
    expect(screen.getByRole('radio', { name: 'blue' })).toHaveProperty('checked', true)
  })

  it('keeps the text being typed', async () => {
    const user = userEvent.setup()
    const { rerender } = render(pane(food))
    await user.type(nameField(), 's')
    rerender(pane({ ...food, name: 'Groceries' }))
    expect(nameField().value).toBe('Foods')
  })

  it('shows the stored name after a save', async () => {
    const user = userEvent.setup()
    const { rerender } = render(pane(food))
    await user.type(nameField(), 's')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    rerender(pane({ ...food, name: 'Foods' }))
    await waitFor(() => expect(nameField().value).toBe('Foods'))
  })
})

describe('the pane of a child', () => {
  it('says that the kind and the colour come from the parent, and offers no colour', () => {
    render(pane(bread))
    expect(screen.getByText('Expense and the colour come from Food.')).toBeTruthy()
    expect(screen.queryByRole('radio', { name: 'green' })).toBeNull()
  })
})

describe('the pane of an archived category', () => {
  it('shows it as archived, without a form', () => {
    render(pane({ ...food, archived: 1 }))
    expect(screen.getByText(/Archived\./)).toBeTruthy()
    expect(screen.queryByLabelText('Name')).toBeNull()
  })
})
