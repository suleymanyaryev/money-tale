import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CellEditor } from './cell-editor'

const lists = {
  items: [{ name: 'Labneh cheese' }, { name: 'Bread' }],
  categories: [{ name: 'Food' }, { name: 'Taxi' }],
  wallets: [{ name: 'Cash' }],
  people: [{ name: 'Wife' }],
  tags: [{ name: 'gift' }],
  events: [{ name: 'Ramadan 2026' }],
  shops: [{ name: 'Ak gaya' }],
}

afterEach(cleanup)

function open(field: 'item' | 'category', initial: string) {
  const onEnd = vi.fn()
  render(<CellEditor field={field} initial={initial} lists={lists} onEnd={onEnd} />)
  return { onEnd, input: screen.getByRole<HTMLInputElement>('textbox') }
}

describe('a cell editor', () => {
  it('keeps an emptied category empty, and does not take the first one', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('category', 'Taxi')
    await user.clear(input)
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: '', create: false }, expect.anything())
  })

  it('completes a name that only holds the typed text, and keeps it on the next Enter', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'Cheese')
    await user.keyboard('{Enter}')
    expect(onEnd).not.toHaveBeenCalled()
    expect(input.value).toBe('Labneh cheese')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'Labneh cheese', create: false }, expect.anything())
  })

  it('ends at once on a name that equals the typed text, in any letter case', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'bread')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'Bread', create: false }, expect.anything())
  })

  it('takes a suggestion that the arrows chose, whatever it holds', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'cheese')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'cheese', create: true }, expect.anything())
  })

  it('lets an Alt shortcut reach the app, but keeps typed keys to itself', async () => {
    const user = userEvent.setup()
    const { input } = open('item', '')
    const seen = vi.fn()
    globalThis.addEventListener('keydown', seen)
    await user.type(input, 'd')
    expect(seen).not.toHaveBeenCalled()
    await user.keyboard('{Alt>}c{/Alt}')
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ key: 'c', altKey: true }))
    globalThis.removeEventListener('keydown', seen)
  })
})
