import { describe, expect, it } from 'vitest'
import type { MonthTransaction } from './day-cards'
import { dayEntries } from './day-entries'
import { extended, idsOfStop, stopsBetween, selectedOf, toggled } from './selection'

const row = (id: string, extra: Partial<MonthTransaction> = {}) =>
  ({
    id,
    categoryId: 'taxi',
    transferId: null,
    receiptId: null,
    amount: -100,
    rate: 1,
    ...extra,
  }) as MonthTransaction

const rows = [
  row('a'),
  row('tea', { receiptId: 'r1', position: 1 }),
  row('milk', { receiptId: 'r1', position: 2 }),
  row('out', { transferId: 't1', categoryId: 'transfer' }),
  row('into', { transferId: 't1', categoryId: 'transfer' }),
  row('fee', { transferId: 't1', categoryId: 'commission' }),
  row('lone-fee', { transferId: 't2', categoryId: 'commission' }),
]
const entries = dayEntries(rows, {
  openId: undefined,
  unfolded: {},
  startUnfolded: false,
  inMain: true,
})
const idsOf = (stop: string) => idsOfStop({ rows, entries }, stop)

describe('what a row of the list stands for', () => {
  it('is itself for a transaction and for a line', () => {
    expect(idsOf('transaction-a')).toEqual(['a'])
    expect(idsOf('transaction-milk')).toEqual(['milk'])
  })

  it('is all listed lines for a receipt, also a folded one', () => {
    expect(idsOf('receipt-row-r1')).toEqual(['tea', 'milk'])
  })

  it('is every listed part for a transfer, and only the fee for one found alone', () => {
    expect(idsOf('transaction-out')).toEqual(['out', 'into', 'fee'])
    expect(idsOf('transaction-lone-fee')).toEqual(['lone-fee'])
  })

  it('is nothing for a row that has left', () => {
    expect(idsOf('transaction-gone')).toEqual([])
    expect(idsOf('receipt-row-gone')).toEqual([])
  })
})

describe('toggling', () => {
  it('adds what is not selected and removes what is', () => {
    expect(toggled(['a'], ['b'])).toEqual(['a', 'b'])
    expect(toggled(['a', 'b'], ['a'])).toEqual(['b'])
  })

  it('completes a receipt of which some lines are selected, and removes a whole one', () => {
    expect(toggled(['a', 'tea'], ['tea', 'milk'])).toEqual(['a', 'tea', 'milk'])
    expect(toggled(['a', 'tea', 'milk'], ['tea', 'milk'])).toEqual(['a'])
  })

  it('changes nothing for no row', () => {
    expect(toggled(['a'], [])).toEqual(['a'])
  })
})

it('extends with what is not selected yet, and never deselects', () => {
  expect(extended(['a', 'b'], ['b', 'c'])).toEqual(['a', 'b', 'c'])
})

it('has the stops between two, both included, whichever is above', () => {
  const stops = ['a', 'b', 'c', 'd']
  expect(stopsBetween(stops, 'b', 'd')).toEqual(['b', 'c', 'd'])
  expect(stopsBetween(stops, 'c', 'a')).toEqual(['a', 'b', 'c'])
  expect(stopsBetween(stops, 'b', 'b')).toEqual(['b'])
})

describe('when the list changes', () => {
  it('drops a row that is not listed', () => {
    expect(selectedOf(new Set(['b', 'c']), { ids: ['a', 'b'], awaited: [] })).toEqual({
      ids: ['b'],
      awaited: [],
    })
  })

  it('takes an awaited row once it is listed', () => {
    const before = { ids: ['a'], awaited: ['back', 'late'] }
    expect(selectedOf(new Set(['a', 'back']), before)).toEqual({
      ids: ['a', 'back'],
      awaited: ['late'],
    })
  })
})
