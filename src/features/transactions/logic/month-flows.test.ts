import { describe, expect, it } from 'vitest'
import { monthFlows } from './month-flows'

const row = (amount: number, rate: number, categoryId: string | null = null, refund = 0) => ({
  amount,
  rate,
  categoryId,
  refund,
})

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
    const withRefund = [row(5000, 1), row(-1500, 1), row(1200, 1, 'juice', 1)]
    expect(monthFlows(withRefund, true)).toEqual({ inflow: 5000, outflow: -300, net: 4700 })
  })

  it('leaves transfers out for all wallets, and counts the half of one wallet', () => {
    const out = row(-52_000, 1, 'transfer')
    const into = row(52_000, 1, 'transfer')

    expect(monthFlows([row(-40, 1), out, into], true)).toEqual({
      inflow: 0,
      outflow: -40,
      net: -40,
    })
    expect(monthFlows([row(-40, 1), out], false)).toEqual({
      inflow: 0,
      outflow: -52_040,
      net: -52_040,
    })
    expect(monthFlows([into], false)).toEqual({ inflow: 52_000, outflow: 0, net: 52_000 })
  })

  it('leaves debt transactions out for all wallets, and counts them by their sign for one', () => {
    const rows = [row(-40, 1), row(-500, 1, 'debt'), row(200, 1, 'debt')]

    expect(monthFlows(rows, true)).toEqual({ inflow: 0, outflow: -40, net: -40 })
    expect(monthFlows(rows, false)).toEqual({ inflow: 200, outflow: -540, net: -340 })
  })

  it('counts the fee of a transfer as money out, for all wallets and for one', () => {
    const out = row(-10_000, 19.5, 'transfer')
    const into = row(10_000, 19.5, 'transfer')
    const fee = row(-500, 19.5, 'commission')

    expect(monthFlows([out, into, fee], true)).toEqual({ inflow: 0, outflow: -9750, net: -9750 })
    expect(monthFlows([out, fee], false)).toEqual({ inflow: 0, outflow: -10_500, net: -10_500 })
  })

  it('counts a correction by its sign, for all wallets and for one', () => {
    const missing = row(-1250, 2, 'correction')
    const found = row(700, 2, 'correction')

    expect(monthFlows([missing, found], true)).toEqual({ inflow: 1400, outflow: -2500, net: -1100 })
    expect(monthFlows([missing, found], false)).toEqual({ inflow: 700, outflow: -1250, net: -550 })
  })

  it('is zero for no rows', () => {
    expect(monthFlows([], true)).toEqual({ inflow: 0, outflow: 0, net: 0 })
  })
})
