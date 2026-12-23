import { describe, expect, it } from 'vitest'
import { matchesTotal } from './matches-total'

const row = (amount: number, extra: object = {}) => ({
  amount,
  rate: 1,
  categoryId: 'taxi',
  refund: 0,
  transferId: null,
  ...extra,
})
const half = (amount: number, transferId = 't1') =>
  row(amount, { categoryId: 'transfer', transferId })
const fee = (amount: number, transferId = 't1') =>
  row(amount, { categoryId: 'commission', transferId })

describe('the total of the matches', () => {
  it('is zero for none', () => {
    expect(matchesTotal([], true)).toEqual({ count: 0, inflow: 0, outflow: 0, net: 0 })
  })

  it('is in the main currency at each row’s stored rate, with no wallet or several', () => {
    const rows = [row(-1000, { rate: 19.5 }), row(-1000, { rate: 20 }), row(5000)]
    expect(matchesTotal(rows, true)).toEqual({
      count: 3,
      inflow: 5000,
      outflow: -39_500,
      net: -34_500,
    })
  })

  it('is in the currency of the one wallet, whatever the rates', () => {
    const rows = [row(-1000, { rate: 19.5 }), row(300, { rate: 20 })]
    expect(matchesTotal(rows, false)).toEqual({ count: 2, inflow: 300, outflow: -1000, net: -700 })
  })

  it('counts transfers and debts, and has them in the sums only for one wallet', () => {
    const debt = row(-700, { categoryId: 'debt' })
    expect(matchesTotal([row(-40), half(-500), half(500), debt], true)).toEqual({
      count: 3,
      inflow: 0,
      outflow: -40,
      net: -40,
    })
    expect(matchesTotal([row(-40), half(-500), debt], false)).toEqual({
      count: 3,
      inflow: 0,
      outflow: -1240,
      net: -1240,
    })
  })

  it('takes a refund off the money out', () => {
    expect(matchesTotal([row(-1500), row(1200, { refund: 1 })], true)).toEqual({
      count: 2,
      inflow: 0,
      outflow: -300,
      net: -300,
    })
  })

  it('has a correction by its sign', () => {
    const found = row(700, { categoryId: 'correction' })
    expect(matchesTotal([found], true)).toEqual({ count: 1, inflow: 700, outflow: 0, net: 700 })
  })

  it('counts a transfer and its fee once, and a fee found alone once', () => {
    expect(matchesTotal([half(-500), half(500), fee(-10)], true)).toEqual({
      count: 1,
      inflow: 0,
      outflow: -10,
      net: -10,
    })
    expect(matchesTotal([fee(-10, 't1'), half(-500, 't2'), fee(-20, 't2')], true)).toMatchObject({
      count: 2,
      outflow: -30,
    })
  })
})
