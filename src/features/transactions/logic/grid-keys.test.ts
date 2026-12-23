import { describe, expect, it } from 'vitest'
import { gridKey, type GridState } from './grid-keys'

const all = [0, 1, 2, 3, 4]
const size = { cols: [all, all, all] }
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

  it('stays at the last row', () => {
    expect(gridKey(selected(2, 3), press('ArrowDown'), size)).toEqual({
      kind: 'select',
      to: { row: 2, col: 3 },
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

  it('clears the cell and starts a retype on a digit, a sign or Backspace', () => {
    expect(gridKey(selected(0, 1), press('7'), size)).toEqual({ kind: 'edit', text: '7' })
    expect(gridKey(selected(0, 1), press('-'), size)).toEqual({ kind: 'edit', text: '-' })
    expect(gridKey(selected(0, 1), press('+'), size)).toEqual({ kind: 'edit', text: '+' })
    expect(gridKey(selected(0, 1), press('Backspace'), size)).toEqual({ kind: 'edit', text: '' })
  })

  it('leaves Escape, and every other letter in any alphabet, alone', () => {
    for (const key of ['Escape', 'd', 'u', 't', 'n', 'x', 'Я', 'ñ']) {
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

describe('a grid with columns that are not shown', () => {
  const shown = [0, 1, 4]
  const gap = { cols: [shown, shown, shown] }

  it('passes over them with the arrows and Tab', () => {
    expect(gridKey(selected(0, 1), press('l'), gap)).toMatchObject({ to: { row: 0, col: 4 } })
    expect(gridKey(selected(0, 4), press('h'), gap)).toMatchObject({ to: { row: 0, col: 1 } })
    expect(gridKey(editing(0, 1), press('Tab'), gap)).toMatchObject({ to: { row: 0, col: 4 } })
    expect(gridKey(editing(0, 4), press('Tab'), gap)).toMatchObject({ to: { row: 1, col: 0 } })
    expect(gridKey(editing(1, 0), press('Tab', { shiftKey: true }), gap)).toMatchObject({
      to: { row: 0, col: 4 },
    })
  })
})

describe('a row with cells that cannot be edited', () => {
  const mixed = { cols: [all, [2, 4], all, [2, 4]] }

  it('has only the others for the arrows and Tab', () => {
    expect(gridKey(selected(1, 2), press('l'), mixed)).toMatchObject({ to: { row: 1, col: 4 } })
    expect(gridKey(selected(1, 2), press('h'), mixed)).toMatchObject({ to: { row: 1, col: 2 } })
    expect(gridKey(editing(0, 4), press('Tab'), mixed)).toMatchObject({ to: { row: 1, col: 2 } })
    expect(gridKey(editing(1, 4), press('Tab'), mixed)).toMatchObject({ to: { row: 2, col: 0 } })
    expect(gridKey(editing(2, 0), press('Tab', { shiftKey: true }), mixed)).toMatchObject({
      to: { row: 1, col: 4 },
    })
  })

  it('is passed over up and down in the column of such a cell', () => {
    expect(gridKey(selected(0, 1), press('j'), mixed)).toMatchObject({ to: { row: 2, col: 1 } })
    expect(gridKey(selected(2, 1), press('k'), mixed)).toMatchObject({ to: { row: 0, col: 1 } })
    expect(gridKey(editing(0, 1), press('Enter'), mixed)).toMatchObject({ to: { row: 2, col: 1 } })
    expect(gridKey(selected(2, 1), press('j'), mixed)).toMatchObject({ to: { row: 2, col: 1 } })
    expect(gridKey(selected(0, 2), press('j'), mixed)).toMatchObject({ to: { row: 1, col: 2 } })
  })
})

describe('an edited cell', () => {
  it('keeps and selects the same field one row down on Enter', () => {
    expect(gridKey(editing(0, 2), press('Enter'), size)).toEqual({
      kind: 'keep',
      to: { row: 1, col: 2 },
    })
  })

  it('keeps and stays on the cell on Enter in the last row', () => {
    expect(gridKey(editing(2, 2), press('Enter'), size)).toEqual({
      kind: 'keep',
      to: { row: 2, col: 2 },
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
