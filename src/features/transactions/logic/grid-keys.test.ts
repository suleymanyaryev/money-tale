import { describe, expect, it } from 'vitest'
import { gridKey, type GridState } from './grid-keys'

const size = { rows: 3, cols: 5 }
const press = (key: string, extra = {}) => ({
  key,
  code: '',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
})
const selected = (row: number, col: number): GridState => ({ row, col, editing: false })
const editing = (row: number, col: number): GridState => ({ row, col, editing: true })

describe('a selected cell', () => {
  it.each([
    ['ArrowRight', 1, 2],
    ['l', 1, 2],
    ['ArrowLeft', 1, 0],
    ['h', 1, 0],
    ['ArrowDown', 2, 1],
    ['j', 2, 1],
    ['ArrowUp', 0, 1],
    ['k', 0, 1],
  ])('moves one cell on %s', (key, row, col) => {
    expect(gridKey(selected(1, 1), press(key), size)).toEqual({
      kind: 'select',
      to: { row, col },
    })
  })

  it('stays at the left, right and top edges', () => {
    expect(gridKey(selected(0, 0), press('h'), size)).toEqual({
      kind: 'select',
      to: { row: 0, col: 0 },
    })
    expect(gridKey(selected(0, 4), press('l'), size)).toEqual({
      kind: 'select',
      to: { row: 0, col: 4 },
    })
    expect(gridKey(selected(0, 2), press('k'), size)).toEqual({
      kind: 'select',
      to: { row: 0, col: 2 },
    })
  })

  it('goes down to the quick line from the last row', () => {
    expect(gridKey(selected(2, 3), press('ArrowDown'), size)).toEqual({
      kind: 'select',
      to: 'quick-line',
    })
  })

  it('reads the keys by position in another layout', () => {
    expect(gridKey(selected(1, 1), press('о', { code: 'KeyJ' }), size)).toEqual({
      kind: 'select',
      to: { row: 2, col: 1 },
    })
  })

  it('starts editing on Enter and i', () => {
    expect(gridKey(selected(0, 0), press('Enter'), size)).toEqual({ kind: 'edit' })
    expect(gridKey(selected(0, 0), press('i'), size)).toEqual({ kind: 'edit' })
  })

  it('clears the cell and starts a retype on a digit or Backspace', () => {
    expect(gridKey(selected(0, 1), press('7'), size)).toEqual({ kind: 'edit', text: '7' })
    expect(gridKey(selected(0, 1), press('Backspace'), size)).toEqual({ kind: 'edit', text: '' })
  })

  it('goes back to the quick line on Escape', () => {
    expect(gridKey(selected(0, 1), press('Escape'), size)).toEqual({
      kind: 'select',
      to: 'quick-line',
    })
  })

  it('deletes on d and undoes on u', () => {
    expect(gridKey(selected(0, 1), press('d'), size)).toEqual({ kind: 'delete' })
    expect(gridKey(selected(0, 1), press('u'), size)).toEqual({ kind: 'undo' })
  })

  it('leaves every other letter, in any alphabet, alone', () => {
    for (const key of ['t', 'n', 'x', 'Я', 'ñ']) {
      expect(gridKey(selected(0, 1), press(key), size)).toBeUndefined()
    }
  })

  it('leaves keys with Cmd, Ctrl or Alt, and other keys, to the app', () => {
    expect(gridKey(selected(0, 1), press('k', { metaKey: true }), size)).toBeUndefined()
    expect(gridKey(selected(0, 1), press('c', { altKey: true }), size)).toBeUndefined()
    expect(gridKey(selected(0, 1), press('d', { ctrlKey: true }), size)).toBeUndefined()
    expect(gridKey(selected(0, 1), press('Tab'), size)).toBeUndefined()
    expect(gridKey(selected(0, 1), press('['), size)).toBeUndefined()
  })
})

describe('an edited cell', () => {
  it('keeps and selects the same field one row down on Enter', () => {
    expect(gridKey(editing(0, 2), press('Enter'), size)).toEqual({
      kind: 'keep',
      to: { row: 1, col: 2 },
    })
  })

  it('keeps and goes to the quick line on Enter in the last row', () => {
    expect(gridKey(editing(2, 2), press('Enter'), size)).toEqual({
      kind: 'keep',
      to: 'quick-line',
    })
  })

  it('keeps and selects the next field on Tab, then the first field of the next row, and stays on the last field', () => {
    expect(gridKey(editing(0, 1), press('Tab'), size)).toEqual({
      kind: 'keep',
      to: { row: 0, col: 2 },
    })
    expect(gridKey(editing(0, 4), press('Tab'), size)).toEqual({
      kind: 'keep',
      to: { row: 1, col: 0 },
    })
    expect(gridKey(editing(2, 4), press('Tab'), size)).toEqual({
      kind: 'keep',
      to: { row: 2, col: 4 },
    })
  })

  it('keeps and selects the previous field on Shift+Tab', () => {
    expect(gridKey(editing(1, 2), press('Tab', { shiftKey: true }), size)).toEqual({
      kind: 'keep',
      to: { row: 1, col: 1 },
    })
    expect(gridKey(editing(1, 0), press('Tab', { shiftKey: true }), size)).toEqual({
      kind: 'keep',
      to: { row: 0, col: 4 },
    })
    expect(gridKey(editing(0, 0), press('Tab', { shiftKey: true }), size)).toEqual({
      kind: 'keep',
      to: { row: 0, col: 0 },
    })
  })

  it('cancels on Escape', () => {
    expect(gridKey(editing(0, 1), press('Escape'), size)).toEqual({ kind: 'cancel' })
  })

  it('leaves every other key to the text field', () => {
    expect(gridKey(editing(0, 1), press('d'), size)).toBeUndefined()
    expect(gridKey(editing(0, 1), press('5'), size)).toBeUndefined()
  })
})
