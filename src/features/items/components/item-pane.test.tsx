import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { ItemRow } from '../logic/item-tree'
import { ItemPane } from './item-pane'
import { pick } from '@/shared/ui/test-pick'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const cheese: ItemRow = { id: 'cheese', name: 'Cheese', parentId: null }
const potato: ItemRow = { id: 'potato', name: 'Potato', parentId: null }
const unused = { hasTransactions: 0, hasProducts: 0 }

const pane = (onSave: (draft: unknown) => Promise<void>) => (
  <ItemPane
    item={potato}
    items={[cheese, potato]}
    uses={unused}
    onSave={onSave}
    onOpenPrices={vi.fn()}
    onMerge={vi.fn()}
    onDelete={vi.fn()}
  />
)

const nameField = () => screen.getByLabelText<HTMLInputElement>('Name')
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })

async function saveRefused(refusal: Error) {
  const user = userEvent.setup()
  render(pane(vi.fn().mockRejectedValue(refusal)))
  await user.type(nameField(), 's{Enter}')
  return user
}

const deleteButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Delete' })
const withUses = (uses: typeof unused | undefined, onDelete = vi.fn()) => (
  <ItemPane
    item={potato}
    items={[cheese, potato]}
    uses={uses}
    onSave={vi.fn()}
    onOpenPrices={vi.fn()}
    onMerge={vi.fn()}
    onDelete={onDelete}
  />
)

describe('Delete of an item', () => {
  it('is disabled for a used item, and described by the reason', () => {
    render(withUses({ hasTransactions: 1, hasProducts: 0 }))

    const reason = screen.getByText(
      'Cannot be deleted while it has transactions. Merge it into another item.',
    )
    expect(deleteButton().disabled).toBe(true)
    expect(deleteButton().getAttribute('aria-describedby')).toBe(reason.id)
  })

  it('deletes an item that nothing uses', async () => {
    const onDelete = vi.fn()
    const user = userEvent.setup()
    render(withUses(unused, onDelete))

    await user.click(deleteButton())
    expect(onDelete).toHaveBeenCalledOnce()
    expect(screen.queryByText(/Cannot be deleted/)).toBeNull()
  })

  it('is disabled with no reason until it is known whether the item is used', () => {
    render(withUses(undefined))

    expect(deleteButton().disabled).toBe(true)
    expect(deleteButton().getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByText(/Cannot be deleted/)).toBeNull()
  })
})

describe('an item form that is refused', () => {
  it('refuses _ at the name field before anything is saved, until a field changes', async () => {
    const onSave = vi.fn()
    const user = userEvent.setup()
    render(pane(onSave))

    await user.clear(nameField())
    await user.type(nameField(), 'white_bread{Enter}')
    const reason = await screen.findByText('An item name cannot have _ in it. Use a space.')
    expect(nameField().getAttribute('aria-describedby')).toBe(reason.id)
    expect(nameField().matches(':focus')).toBe(true)
    expect(onSave).not.toHaveBeenCalled()

    await user.type(nameField(), 's')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows a used name at the name field, and keeps the typed text', async () => {
    await saveRefused(new NameTakenError('Another item already has this name.'))

    const reason = await screen.findByText('Another item already has this name.')
    expect(nameField().getAttribute('aria-describedby')).toBe(reason.id)
    expect(nameField().value).toBe('Potatos')
  })

  it('shows another refusal under the form', async () => {
    await saveRefused(new IntegrityError('This no longer exists.'))

    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'This no longer exists.')
    expect(nameField().getAttribute('aria-invalid')).toBeNull()
  })

  it('says the item could not be saved when something else fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await saveRefused(new Error('disk'))

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'The item could not be saved. Try again.',
    )
  })
})

describe('the form of a new item', () => {
  it('says the item could not be saved when the add fails with no reason', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = userEvent.setup()
    render(
      <ItemPane
        items={[cheese, potato]}
        uses={undefined}
        onOpenPrices={vi.fn()}
        onSave={vi.fn().mockRejectedValue(new Error('disk'))}
        onMerge={vi.fn()}
        onDelete={vi.fn()}
      />,
    )
    await user.type(nameField(), 'Feta{Enter}')

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The item could not be saved. Try again.')
    expect(nameField().value).toBe('Feta')
    await pick(user, screen.getByLabelText('Parent'), 'Cheese')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

const changes = [
  ['a letter in Name', (user: UserEvent) => user.type(nameField(), 's')],
  ['a chosen parent', (user: UserEvent) => pick(user, screen.getByLabelText('Parent'), 'Cheese')],
] as const

describe.each(changes)('after a refused save, %s', (_, change) => {
  it.each([
    ['under Name', new NameTakenError('Another item already has this name.')],
    ['above Save', new IntegrityError('This no longer exists.')],
  ])('clears the refusal %s', async (_, refusal) => {
    const user = await saveRefused(refusal)
    await screen.findByRole('alert')

    await change(user)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('a save that is still running', () => {
  it('dims Save and takes no second press until it ends', async () => {
    const saving = Promise.withResolvers<void>()
    const onSave = vi.fn().mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(pane(onSave))
    await user.type(nameField(), 's')

    await user.click(saveButton())
    expect(saveButton().getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(saveButton().disabled).toBe(false)
    await user.click(saveButton())
    await user.type(nameField(), '{Enter}')
    expect(onSave).toHaveBeenCalledTimes(1)

    saving.resolve()
    await waitFor(() => expect(saveButton().getAttribute('aria-disabled')).toBeNull())
  })
})
