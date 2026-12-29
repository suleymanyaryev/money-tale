import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { requestMerge } from '@/shared/panes/merge-request'
import type { CategoryRow, TreeRow } from '../logic/category-tree'
import { CategoryPane } from './category-pane'
import { offered, pick } from '@/shared/ui/test-pick'

afterEach(cleanup)

const food: TreeRow = {
  id: 'food',
  name: 'Food',
  kind: 'expense',
  parentId: null,
  icon: 'utensils',
  color: 'green',
  archived: 0,
}
const bread: TreeRow = {
  ...food,
  id: 'bread',
  name: 'Bread',
  parentId: 'food',
  icon: 'croissant',
  color: 'green',
}
const home: CategoryRow = { ...food, id: 'home', name: 'Home', icon: 'house', color: 'amber' }
const salary: CategoryRow = { ...food, id: 'salary', name: 'Salary', kind: 'income', color: 'teal' }
const categories: CategoryRow[] = [food, { ...bread, color: null }, home, salary]

const pane = (category: TreeRow | undefined, onSave = vi.fn().mockResolvedValue(null)) => (
  <CategoryPane
    category={category}
    categories={categories}
    kind="expense"
    uses={{ hasTransactions: 0 }}
    onSave={onSave}
    onArchive={vi.fn()}
    onMerge={vi.fn()}
    onDelete={vi.fn()}
  />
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
    expect(nameField().value).toBe('Food')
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

const radio = (name: string) => screen.getByRole('radio', { name })

const changes = [
  ['a letter in Name', (user: UserEvent) => user.type(nameField(), 's')],
  ['a chosen parent', (user: UserEvent) => pick(user, screen.getByLabelText('Parent'), 'Home')],
  ['a chosen kind', (user: UserEvent) => user.click(radio('Income'))],
  ['a chosen colour', (user: UserEvent) => user.click(radio('red'))],
  ['a chosen icon', (user: UserEvent) => user.click(radio('Apple'))],
] as const

describe.each(changes)('after a refused save, %s', (_, change) => {
  it.each([
    ['under Name', new NameTakenError('Another category here already has this name.')],
    ['above Save', new IntegrityError('“Food” is archived.')],
  ])('clears the refusal %s', async (_, refusal) => {
    const user = userEvent.setup()
    render(pane(undefined, vi.fn().mockRejectedValue(refusal)))
    await user.type(nameField(), 'Pets{Enter}')
    await screen.findByRole('alert')

    await change(user)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('a save that is still running', () => {
  it.each([
    ['Save', home as TreeRow],
    ['Add category', undefined],
  ])('dims %s and takes no second press until it ends', async (label, category) => {
    const saving = Promise.withResolvers<void>()
    const onSave = vi.fn().mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(pane(category, onSave))
    await user.type(nameField(), 's')
    const save = screen.getByRole<HTMLButtonElement>('button', { name: label })

    await user.click(save)
    expect(save.getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(save.disabled).toBe(false)
    await user.click(save)
    await user.type(nameField(), '{Enter}')
    expect(onSave).toHaveBeenCalledTimes(1)

    saving.resolve()
    await waitFor(() => expect(save.getAttribute('aria-disabled')).toBeNull())
  })
})

describe('the icon and colour pickers', () => {
  it('are radio groups, with a name for each choice, that the arrow keys move through', async () => {
    const user = userEvent.setup()
    render(pane(food))
    expect(screen.getByRole('radio', { name: 'green' })).toHaveProperty('checked', true)
    expect(screen.getByRole('radio', { name: 'Fork and knife' })).toHaveProperty('checked', true)

    screen.getByRole('radio', { name: 'green' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'teal' })).toHaveProperty('checked', true)
  })

  it('saves the chosen icon and colour', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    const user = userEvent.setup()
    render(pane(food, onSave))
    await user.click(screen.getByRole('radio', { name: 'red' }))
    await user.click(screen.getByRole('radio', { name: 'Apple' }))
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
    expect(screen.getByRole('radio', { name: 'Scissors' })).toBeTruthy()
    expect(screen.queryByRole('radio', { name: 'Fork and knife' })).toBeNull()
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

describe('the icon choices', () => {
  it('are named in words, as a screen reader says them', () => {
    render(pane(food))
    expect(screen.getByRole('radio', { name: 'Fork and knife' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Taxi' })).toBeTruthy()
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

  it('shows only the name, a note and Bring back, without its kind or parent', () => {
    render(
      <CategoryPane
        category={{ ...bread, archived: 1 }}
        categories={categories}
        kind="expense"
        uses={undefined}
        onSave={vi.fn()}
        onArchive={vi.fn()}
        onMerge={vi.fn()}
        onDelete={vi.fn()}
        onBringBack={vi.fn()}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Bread' })).toBeTruthy()
    expect(screen.queryByText(/Expense/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Bring back' })).toBeTruthy()
  })
})

const unused = { hasTransactions: 0 }

const withActions = (onMerge = vi.fn(), onDelete = vi.fn(), onSave = vi.fn()) => (
  <CategoryPane
    category={bread}
    categories={categories}
    kind="expense"
    onSave={onSave}
    onArchive={vi.fn()}
    onMerge={onMerge}
    onDelete={onDelete}
    uses={unused}
  />
)

// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element

describe('the actions under the form', () => {
  it('are not there for a new category', () => {
    render(pane(undefined))
    expect(screen.queryByRole('button', { name: 'Merge' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })

  it('delete at once, with no question', async () => {
    const onDelete = vi.fn()
    const user = userEvent.setup()
    render(withActions(vi.fn(), onDelete))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('open the "Merge into" select with the focus, listing the active categories of the same kind', async () => {
    const user = userEvent.setup()
    render(withActions())
    expect(screen.queryByLabelText('Merge into')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Merge' }))
    const select = screen.getByLabelText('Merge into')
    expect(hasFocus(select)).toBe(true)
    expect(await offered(user, select)).toEqual(['Food', 'Home'])
  })

  it('merge into the chosen category with a button that names it', async () => {
    const onMerge = vi.fn()
    const user = userEvent.setup()
    render(withActions(onMerge))
    await user.click(screen.getByRole('button', { name: 'Merge' }))
    expect(screen.queryByRole('button', { name: /^Merge into/ })).toBeNull()

    await pick(user, screen.getByLabelText('Merge into'), 'Home')
    await user.click(screen.getByRole('button', { name: 'Merge into Home' }))
    expect(onMerge).toHaveBeenCalledWith('home')
  })

  it('open the select when the palette asks, and focus it again when asked twice', () => {
    render(withActions())
    act(() => requestMerge('bread'))
    const select = screen.getByLabelText('Merge into')
    expect(hasFocus(select)).toBe(true)

    screen.getByRole('button', { name: 'Merge' }).focus()
    act(() => requestMerge('bread'))
    expect(hasFocus(select)).toBe(true)
  })

  it('keep the select closed for another category', () => {
    render(withActions())
    act(() => requestMerge('home'))
    expect(screen.queryByLabelText('Merge into')).toBeNull()
  })

  it('leave a refusal of the form as it is while a target is picked', async () => {
    const onSave = vi
      .fn()
      .mockRejectedValue(new NameTakenError('Another category here already has this name.'))
    const user = userEvent.setup()
    render(withActions(vi.fn(), vi.fn(), onSave))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Another category here already has this name.')

    await user.click(screen.getByRole('button', { name: 'Merge' }))
    await user.type(screen.getByLabelText('Merge into'), 'Hom')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Merge into Home' })).toBeTruthy()
    expect(screen.getByText('Another category here already has this name.')).toBeTruthy()
  })

  it('do not save the form with Enter in "Merge into", its popup closed', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(withActions(vi.fn(), vi.fn(), onSave))
    await user.click(screen.getByRole('button', { name: 'Merge' }))
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onSave).not.toHaveBeenCalled()
  })
})

const deleteButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Delete' })
const withUses = (category: TreeRow, uses: typeof unused | undefined) => (
  <CategoryPane
    category={category}
    categories={categories}
    kind="expense"
    uses={uses}
    onSave={vi.fn()}
    onArchive={vi.fn()}
    onMerge={vi.fn()}
    onDelete={vi.fn()}
  />
)

describe('Delete of a category that cannot be deleted', () => {
  it.each([
    [food, unused, 'Cannot be deleted while it has categories under it.'],
    [
      bread,
      { hasTransactions: 1 },
      'Cannot be deleted while it has transactions. Merge it into another category.',
    ],
  ])('is disabled and described by the reason, for %#', (category, uses, text) => {
    render(withUses(category, uses))

    const reason = screen.getByText(text)
    expect(deleteButton().disabled).toBe(true)
    expect(deleteButton().getAttribute('aria-describedby')).toBe(reason.id)
  })

  it('is disabled with no reason until it is known whether the category is used', () => {
    render(withUses(bread, undefined))

    expect(deleteButton().disabled).toBe(true)
    expect(deleteButton().getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByText(/Cannot be deleted/)).toBeNull()
  })
})
