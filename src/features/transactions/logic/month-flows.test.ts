import { describe, expect, it } from 'vitest'
import { monthFlows } from './month-flows'

const row = (amount: number, rate: number, refund = 0) => ({ amount, rate, refund })

describe('month flows', () => {
  const rows = [row(-1000, 19.5), row(250, 1), row(-3, 0.5), row(5000, 19.5), row(-40, 1)]

  it('adds money in and money out in the wallet’s own currency, ignoring the rates', () => {
    expect(monthFlows(rows, false)).toEqual({ inflow: 5250, outflow: -1043, net: 4207 })
  })

  it('converts each row with its own stored rate for all wallets', () => {
    // in: 250 + 97500; out: -19500 + -2 (1.5 rounds away from zero) + -40
    expect(monthFlows(rows, true)).toEqual({ inflow: 97_750, outflow: -19_542, net: 78_208 })
  })

  it('takes a refund off the money out, never into the money in', () => {
    const withRefund = [row(5000, 1), row(-1500, 1), row(1200, 1, 1)]
    expect(monthFlows(withRefund, true)).toEqual({ inflow: 5000, outflow: -300, net: 4700 })
  })

  it('is zero for no rows', () => {
    expect(monthFlows([], true)).toEqual({ inflow: 0, outflow: 0, net: 0 })
  })
})
