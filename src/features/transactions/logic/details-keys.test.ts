import { describe, expect, it } from 'vitest'
import { detailsEditKey, detailsKey } from './details-keys'

const press = (key: string, extra = {}) => ({
  key,
  code: '',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
})
const at = (index: number, field: 'amount' | 'finish' = 'amount') => ({
  at: index,
  count: 7,
  field,
})

describe('the keys of the details pane', () => {
  it.each([
    ['ArrowDown', 3],
    ['j', 3],
    ['ArrowUp', 1],
    ['k', 1],
  ])('moves to another field with %s', (key, to) => {
    expect(detailsKey(press(key), at(2))).toEqual({ kind: 'select', at: to })
  })

  it('stays at the first and the last field', () => {
    expect(detailsKey(press('k'), at(0))).toEqual({ kind: 'select', at: 0 })
    expect(detailsKey(press('j'), at(6))).toEqual({ kind: 'select', at: 6 })
  })

  it('edits a field with Enter, and switches "to finish"', () => {
    expect(detailsKey(press('Enter'), at(2))).toEqual({ kind: 'edit' })
    expect(detailsKey(press('Enter'), at(6, 'finish'))).toEqual({ kind: 'switch' })
  })

  it('goes back to the add pane with Esc and n, and to the list with h and Left', () => {
    expect(detailsKey(press('Escape'), at(2))).toEqual({ kind: 'add' })
    expect(detailsKey(press('n'), at(2))).toEqual({ kind: 'add' })
    expect(detailsKey(press('h'), at(2))).toEqual({ kind: 'list' })
    expect(detailsKey(press('ArrowLeft'), at(2))).toEqual({ kind: 'list' })
  })

  it('deletes with d and undoes with u', () => {
    expect(detailsKey(press('d'), at(2))).toEqual({ kind: 'delete' })
    expect(detailsKey(press('u'), at(2))).toEqual({ kind: 'undo' })
  })

  it('takes every other letter, of any alphabet, so it never reaches the section shortcuts', () => {
    expect(detailsKey(press('i'), at(2))).toEqual({ kind: 'ignore' })
    expect(detailsKey(press('ф'), at(2))).toEqual({ kind: 'ignore' })
  })

  it('leaves keys with a modifier, and keys that are not letters, to the app', () => {
    expect(detailsKey(press('k', { metaKey: true }), at(2))).toBeUndefined()
    expect(detailsKey(press('d', { altKey: true }), at(2))).toBeUndefined()
    expect(detailsKey(press('Tab'), at(2))).toBeUndefined()
    expect(detailsKey(press('5'), at(2))).toBeUndefined()
  })
})

describe('the keys while a field is edited', () => {
  it('keeps the field with Enter and stays on it', () => {
    expect(detailsEditKey(press('Enter'), at(2))).toEqual({ kind: 'keep', to: 2 })
  })

  it('keeps and moves on with Tab, and back with Shift+Tab, staying at the ends', () => {
    expect(detailsEditKey(press('Tab'), at(2))).toEqual({ kind: 'keep', to: 3 })
    expect(detailsEditKey(press('Tab', { shiftKey: true }), at(2))).toEqual({ kind: 'keep', to: 1 })
    expect(detailsEditKey(press('Tab'), at(6))).toEqual({ kind: 'keep', to: 6 })
    expect(detailsEditKey(press('Tab', { shiftKey: true }), at(0))).toEqual({ kind: 'keep', to: 0 })
  })

  it('cancels with Esc', () => {
    expect(detailsEditKey(press('Escape'), at(2))).toEqual({ kind: 'cancel' })
  })
})
