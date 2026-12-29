import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CreateProduct } from './create-product'

const stored = vi.hoisted(() => ({ createListName: vi.fn(), createProduct: vi.fn() }))

vi.mock('../utils/create-list-name', () => stored)

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

function open() {
  stored.createListName.mockResolvedValue({ id: 'soap' })
  stored.createProduct.mockResolvedValue({ id: 'ariel' })
  const onCreated = vi.fn()
  const onCancel = vi.fn()
  render(
    <CreateProduct
      name="ariel 4kg"
      lists={{
        items: [{ id: 'powder', name: 'Washing powder' }],
        categories: [],
        wallets: [],
        people: [],
        tags: [],
        events: [],
        shops: [],
        units: [],
      }}
      onCreated={onCreated}
      onCancel={onCancel}
      className=""
    />,
  )
  return { user: userEvent.setup(), input: screen.getByRole('textbox'), onCreated, onCancel }
}

const composing = (input: Element, ...keys: string[]) => {
  for (const key of keys) {
    fireEvent.keyDown(input, { key, isComposing: true })
  }
}

describe('the item field of "Create product" while an input method composes', () => {
  it('creates nothing, then creates the product with the next Enter', async () => {
    const { user, input, onCreated, onCancel } = open()
    await user.type(input, 'washing powder')

    composing(input, 'ArrowDown', 'Escape', 'Tab', 'Enter')
    expect(stored.createListName).not.toHaveBeenCalled()
    expect(stored.createProduct).not.toHaveBeenCalled()
    expect(onCancel).not.toHaveBeenCalled()
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('Washing powder')

    await user.keyboard('{Enter}')
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce())
    expect(stored.createProduct).toHaveBeenCalledExactlyOnceWith('ariel 4kg', 'powder')
  })

  it('shows no refusal for Enter or Tab on an empty field, and shows it for the next Tab', async () => {
    const { user, input } = open()

    composing(input, 'Enter', 'Tab')
    expect(screen.queryByRole('alert')).toBeNull()

    await user.keyboard('{Tab}')
    expect(screen.getByRole('alert').textContent).toBe('needs an item')
  })
})
