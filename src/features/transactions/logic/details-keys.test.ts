import { describe, expect, it } from 'vitest'
import type { DetailField } from './details'
import { detailsEditKey, detailsKey } from './details-keys'
import type { TransferField } from './transfer-details'

const press = (key: string, extra = {}) => ({
  key,
  code: '',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
})
const at = (index: number, field: DetailField | TransferField = 'amount') => ({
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

  it('edits a field with Enter, and switches a mark', () => {
    expect(detailsKey(press('Enter'), at(2))).toEqual({ kind: 'edit' })
    expect(detailsKey(press('Enter'), at(6, 'finish'))).toEqual({ kind: 'switch' })
    expect(detailsKey(press('Enter'), at(6, 'refund'))).toEqual({ kind: 'switch' })
  })

  it.each(['product', 'price per unit', 'receipt'] as const)(
    'does not edit the %s, only shown there',
    (field) => {
      expect(detailsKey(press('Enter'), at(6, field))).toBeUndefined()
    },
  )

  it('goes to the list with h only', () => {
    expect(detailsKey(press('h'), at(2))).toEqual({ kind: 'list' })
    expect(detailsKey(press('ArrowLeft'), at(2))).toBeUndefined()
  })

  it('leaves Esc, and every other letter of any alphabet, alone', () => {
    for (const key of ['Escape', 'n', 'd', 'u', 'i', 'ф']) {
      expect(detailsKey(press(key), at(2))).toBeUndefined()
    }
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
