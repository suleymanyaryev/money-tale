import { describe, expect, it } from 'vitest'
import { spreadDiscount } from './discount-spread'

const line = (id: string, amount: number, extra = {}) => ({
  id,
  amount,
  priceBeforeDiscount: null as number | null,
  refund: 0,
  currency: 'TMT',
  headerCurrency: 'TMT',
  ...extra,
})
type Line = ReturnType<typeof line>

const spent = (...amounts: number[]) => amounts.map((amount, at) => line(`l${at + 1}`, -amount))

function spread(lines: Line[], discount: Parameters<typeof spreadDiscount>[1]) {
  const result = spreadDiscount(lines, discount)
  if (!result.ok) {
    throw new Error(result.reason)
  }
  return result.lines
}
const amounts = (lines: Line[], discount: Parameters<typeof spreadDiscount>[1]) =>
  spread(lines, discount).map(({ amount }) => amount)

describe('spreading a discount', () => {
  it('takes a percent off every line and keeps the price before it', () => {
    expect(spread(spent(3000, 2000), { percent: '10' })).toEqual([
      { id: 'l1', amount: -2700, priceBeforeDiscount: -3000 },
      { id: 'l2', amount: -1800, priceBeforeDiscount: -2000 },
    ])
  })

  it('brings the lines to a paid total', () => {
    expect(spread(spent(3000, 2000), { paidTotal: 4500 })).toEqual([
      { id: 'l1', amount: -2700, priceBeforeDiscount: -3000 },
      { id: 'l2', amount: -1800, priceBeforeDiscount: -2000 },
    ])
  })

  it('rounds each cut down and puts the leftover on the largest line', () => {
    // 100 off 1000: the shares are 33.3, 33.4 and 33.3, so 1 is left over.
    expect(amounts(spent(333, 334, 333), { paidTotal: 900 })).toEqual([-300, -300, -300])
  })

  it('puts the leftover on the first of equal largest lines', () => {
    // 10 off 301: the shares are 0.03, 4.98 and 4.98, so 2 are left over.
    expect(amounts(spent(1, 150, 150), { paidTotal: 291 })).toEqual([-144, -146])
  })

  it('rounds the paid total of a percent with a half going up', () => {
    // 12.5 % off 1.00 leaves 87.5 tennesi.
    expect(amounts(spent(100), { percent: '12.5' })).toEqual([-88])
    expect(amounts(spent(1005), { percent: '50' })).toEqual([-503])
  })

  it('works on the amounts paid now and keeps an earlier price before discount', () => {
    const lines = [line('a', -1000, { priceBeforeDiscount: -1500 }), line('b', -1000)]
    expect(spread(lines, { percent: '10' })).toEqual([
      { id: 'a', amount: -900, priceBeforeDiscount: -1500 },
      { id: 'b', amount: -900, priceBeforeDiscount: -1000 },
    ])
  })

  it('leaves a money-in line alone, and counts it in the paid sum', () => {
    const lines = [line('a', -3000), line('b', 1000), line('c', -3000)]
    // 5000 was paid, so 500 comes off the two lines of 6000.
    expect(spread(lines, { percent: '10' })).toEqual([
      { id: 'a', amount: -2750, priceBeforeDiscount: -3000 },
      { id: 'c', amount: -2750, priceBeforeDiscount: -3000 },
    ])
  })

  it('takes a percent off the other lines as if a refund were not there', () => {
    const lines = [line('a', -5000), line('b', 1200, { refund: 1 }), line('c', -3000)]
    expect(spread(lines, { percent: '10' })).toEqual([
      { id: 'a', amount: -4500, priceBeforeDiscount: -5000 },
      { id: 'c', amount: -2700, priceBeforeDiscount: -3000 },
    ])
  })

  it('brings the whole receipt to a paid total, a refund counted but left as it is', () => {
    // 80.00 less the refund of 12.00 is 68.00, so 8.00 comes off the two other lines.
    const lines = [line('a', -5000), line('b', 1200, { refund: 1 }), line('c', -3000)]
    expect(spread(lines, { paidTotal: 6000 })).toEqual([
      { id: 'a', amount: -4500, priceBeforeDiscount: -5000 },
      { id: 'c', amount: -2700, priceBeforeDiscount: -3000 },
    ])
  })

  it('leaves a line in another currency alone, and out of the sum', () => {
    const lines = [line('a', -2000), line('b', -9000, { currency: 'USD' })]
    expect(spread(lines, { paidTotal: 1500 })).toEqual([
      { id: 'a', amount: -1500, priceBeforeDiscount: -2000 },
    ])
  })

  it('does not touch a line whose cut rounds down to nothing', () => {
    expect(spread(spent(1, 1000), { percent: '10' })).toEqual([
      { id: 'l2', amount: -900, priceBeforeDiscount: -1000 },
    ])
  })

  it('stays exact when a share times the discount is more than a number holds', () => {
    // In floating point the second line would come to 620,203,461.
    expect(amounts(spent(1_913_495_794, 868_284_844), { paidTotal: 1_986_986_170 })).toEqual([
      -1_366_782_710, -620_203_460,
    ])
  })

  it('adds up exactly to the paid total for many made-up receipts', () => {
    // A fixed sequence, so a failure repeats.
    let seed = 7
    const random = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647
      return seed % below
    }
    let done = 0
    for (let round = 0; round < 2000; round++) {
      const lines = spent(
        ...Array.from({ length: 1 + random(30) }, () => 1 + random(round % 2 ? 50 : 100_000)),
      )
      const sum = -lines.reduce((total, { amount }) => total + amount, 0)
      if (sum === 1) {
        continue
      }
      const paidTotal = 1 + random(sum - 1)
      const result = spreadDiscount(lines, { paidTotal })
      if (!result.ok) {
        expect(result.reason).toContain('to zero')
        continue
      }
      done++
      const changed = new Map(result.lines.map((after) => [after.id, after]))
      const after = lines.map(({ id, amount }) => changed.get(id)?.amount ?? amount)
      expect(after.reduce((total, amount) => total + amount, 0)).toBe(-paidTotal)
      expect(Math.max(...after)).toBeLessThan(0)
      for (const { id, amount } of lines) {
        const line = changed.get(id)
        expect(!line || (line.priceBeforeDiscount === amount && line.amount > amount)).toBe(true)
      }
    }
    expect(done).toBeGreaterThan(1000)
  })
})

const reasonOf = (lines: Line[], discount: Parameters<typeof spreadDiscount>[1]) => {
  const result = spreadDiscount(lines, discount)
  return result.ok ? undefined : result.reason
}

describe('a refused discount', () => {
  it('needs a line it can cover', () => {
    const none = 'There is no line to discount.'
    expect(reasonOf([], { percent: '10' })).toBe(none)
    expect(reasonOf([], { paidTotal: 100 })).toBe(none)
    expect(reasonOf([line('a', 1000)], { percent: '10' })).toBe(none)
    expect(reasonOf([line('a', -1000, { currency: 'USD' })], { percent: '10' })).toBe(none)
  })

  it.each(['0', '0.0', '100', '100.5', '250'])('refuses %s percent', (percent) => {
    expect(reasonOf(spent(1000), { percent })).toBe('Type a percent above 0 and below 100.')
  })

  it.each([0, -500])('refuses a paid total of %s', (paidTotal) => {
    expect(reasonOf(spent(1000), { paidTotal })).toBe('Type an amount above zero.')
  })

  it.each([1000, 1200])('refuses a paid total of %s for a sum of 1000', (paidTotal) => {
    expect(reasonOf(spent(600, 400), { paidTotal })).toBe(
      'The paid total must be less than the sum of the lines.',
    )
  })

  it('refuses a paid total that is not less than the sum with its refunds', () => {
    const lines = [line('a', -5000), line('b', 1200, { refund: 1 })]
    expect(reasonOf(lines, { paidTotal: 3800 })).toBe(
      'The paid total must be less than the sum of the lines.',
    )
  })

  it('needs a line beside the refunds', () => {
    expect(reasonOf([line('a', 1200, { refund: 1 })], { percent: '10' })).toBe(
      'There is no line to discount.',
    )
  })

  it('refuses a percent that changes nothing or leaves nothing', () => {
    expect(reasonOf(spent(4), { percent: '10' })).toBe('The amount is too small for this percent.')
    expect(reasonOf(spent(4), { percent: '99' })).toBe('The amount is too small for this percent.')
  })

  it('refuses any discount when no more was paid than came in', () => {
    const lines = [line('a', -1000), line('b', 1000)]
    expect(reasonOf(lines, { percent: '10' })).toBe('The amount is too small for this percent.')
    expect(reasonOf([line('a', -1000), line('b', 1500)], { percent: '10' })).toBe(
      'The amount is too small for this percent.',
    )
  })

  it('refuses a leftover that would take the largest line to zero', () => {
    // 2 off 3 lines of 1: every share is below 1, so all of it falls on the first.
    expect(reasonOf(spent(1, 1, 1), { paidTotal: 1 })).toBe(
      'The discount would take a line to zero.',
    )
  })
})
