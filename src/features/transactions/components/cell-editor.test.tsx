import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pane } from '@/shared/panes/pane'
import { composing } from '@/shared/ui/test-composing'
import type { CellField } from '../logic/cell-value'
import { CellEditor } from './cell-editor'

vi.mock('../utils/create-list-name', () => ({}))

const lists = {
  items: [
    { id: 'labneh', name: 'Labneh cheese' },
    { id: 'bread', name: 'Bread' },
  ],
  categories: [
    { id: 'food', name: 'Food' },
    { id: 'taxi', name: 'Taxi' },
  ],
  wallets: [{ id: 'cash', name: 'Cash' }],
  people: [
    { id: 'wife', name: 'Wife' },
    { id: 'son', name: 'My son' },
  ],
  tags: [{ id: 'gift', name: 'gift' }],
  events: [{ id: 'ramadan', name: 'Ramadan 2026' }],
  shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
  units: [],
  products: [],
}

afterEach(cleanup)

function open(field: CellField, initial: string) {
  const onEnd = vi.fn()
  render(<CellEditor field={field} initial={initial} lists={lists} onEnd={onEnd} />)
  return { onEnd, input: screen.getByRole<HTMLInputElement>('textbox') }
}

const highlighted = () => screen.getByRole('option', { selected: true }).textContent

describe('a cell editor', () => {
  it('keeps an emptied category empty, and does not take the first one', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('category', 'Taxi')
    await user.clear(input)
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: '' }, expect.anything())
  })

  it('completes a name that only holds the typed text, and keeps it on the next Enter', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'Cheese')
    await user.keyboard('{Enter}')
    expect(onEnd).not.toHaveBeenCalled()
    expect(input.value).toBe('Labneh cheese')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'Labneh cheese' }, expect.anything())
  })

  it('ends at once on a name that equals the typed text, in any letter case', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'bread')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'Bread' }, expect.anything())
  })

  it('takes a suggestion that the arrows chose, whatever it holds', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'cheese')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'cheese' }, expect.anything())
  })

  it('completes the name typed at the end of a People cell and keeps the pieces before it', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('people', '@Wife')
    await user.type(input, ' @son')
    await user.keyboard('{Enter}')
    expect(onEnd).not.toHaveBeenCalled()
    expect(input.value).toBe('@Wife @My_son')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: '@Wife @My_son' }, expect.anything())
  })

  it('closes the suggestions on Esc and keeps the text, and ends the edit on the next Esc', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'bre{Escape}')
    expect(screen.queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
    expect(input.value).toBe('bre')
    expect(onEnd).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onEnd).toHaveBeenCalledWith({ text: 'bre' }, expect.objectContaining({ key: 'Escape' }))
  })

  it('offers Create for an unknown name in a cell, and ends with the whole text', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('tags', '')
    await user.type(input, '#work')
    await user.keyboard('{Tab}')
    expect(onEnd).toHaveBeenCalledWith({ text: '#work' }, expect.anything())
  })

  it('suggests only the shops in the More cell', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('more', '?')
    await user.type(input, ' shop:ak')
    await user.keyboard('{Enter}')
    expect(input.value).toBe('? shop:Ak_gaya')
    await user.keyboard('{Enter}')
    expect(onEnd).toHaveBeenCalledWith({ text: '? shop:Ak_gaya' }, expect.anything())
  })

  it('leaves the keys to an input method that is composing', async () => {
    const user = userEvent.setup()
    const { onEnd, input } = open('item', '')
    await user.type(input, 'Cheese')
    const before = highlighted()

    composing(input, 'ArrowDown', 'ArrowUp', 'Escape', 'Tab', 'Enter')
    expect(highlighted()).toBe(before)
    expect(input.value).toBe('Cheese')
    expect(onEnd).not.toHaveBeenCalled()

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(input.value).toBe('Labneh cheese')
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

it.each(['Meta', 'Control'])(
  'leaves Enter with %s to the app, with the field and its text as they are',
  async (modifier) => {
    const user = userEvent.setup()
    const onEnd = vi.fn()
    const heard = vi.fn((event: KeyboardEvent) => event.defaultPrevented)
    addEventListener('keydown', heard)
    render(
      <Pane number={2} start={() => {}}>
        <CellEditor field="item" initial="" lists={lists} onEnd={onEnd} />
      </Pane>,
    )
    // With a suggestion that Enter alone would take.
    await user.keyboard(['bread{', modifier, '>}{Enter}{/', modifier, '}'].join(''))
    removeEventListener('keydown', heard)

    const input = screen.getByRole<HTMLInputElement>('textbox')
    expect(onEnd).not.toHaveBeenCalled()
    expect(input.value).toBe('bread')
    expect(input.matches(':focus')).toBe(true)
    const enter = heard.mock.calls.findIndex(([event]) => event.key === 'Enter')
    expect(heard.mock.results[enter]!.value).toBe(false)
  },
)
