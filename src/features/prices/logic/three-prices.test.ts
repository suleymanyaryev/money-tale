import { describe, expect, it } from 'vitest'
import { priceHistoryOf } from './price-history'
import type { Purchase } from './purchase'
import { barePurchase } from './purchase-fixture'
import { marksOf } from './three-prices'

/** `day` is a day of December. One kilo, unless `extra` says more. */
const bought = (
  id: string,
  day: number,
  amount: number,
  extra: Partial<Purchase> = {},
): Purchase => ({
  ...barePurchase,
  id,
  date: `2026-12-${String(day).padStart(2, '0')}`,
  amount: -amount,
  unitId: 'kg',
  ...extra,
})

/** The ids of the last, the lowest and the highest. */
function threeOf(...purchases: Purchase[]) {
  const { three } = priceHistoryOf(purchases)
  return three && [three.last.id, three.lowest.id, three.highest.id]
}

describe('the last, lowest and highest price', () => {
  it('are of the newest, the cheapest and the dearest purchase', () => {
    expect(
      threeOf(
        bought('first', 1, 1200),
        bought('cheap', 2, 800),
        bought('dear', 3, 1800),
        bought('newest', 4, 1100),
      ),
    ).toEqual(['newest', 'cheap', 'dear'])
  })

  it('has as last the one entered later of two on one day', () => {
    const early = { createdAt: '2026-12-10T10:00:00.000Z' }
    const late = { createdAt: '2026-12-10T11:00:00.000Z' }
    expect(threeOf(bought('late', 10, 900, late), bought('early', 10, 800, early))?.[0]).toBe(
      'late',
    )
  })

  it('are of the purchases listed only', () => {
    const pack = { unitId: 'pack' }
    expect(
      threeOf(
        bought('cheap pack', 1, 100, pack),
        bought('dear pack', 2, 9000, pack),
        bought('older', 3, 900),
        bought('newer', 4, 1000),
      ),
    ).toEqual(['newer', 'older', 'newer'])
  })

  it('are picked on the exact price when two show the same', () => {
    // Both show 3.33: one is 3.33, the other 3.333…
    expect(threeOf(bought('lower', 1, 333), bought('higher', 2, 1000, { quantity: 3000 }))).toEqual(
      ['higher', 'lower', 'higher'],
    )
    expect(threeOf(bought('higher', 1, 1000, { quantity: 3000 }), bought('lower', 2, 333))).toEqual(
      ['lower', 'lower', 'higher'],
    )
  })

  it('are of the newest on a tie, also when the amounts differ', () => {
    expect(
      threeOf(
        bought('low', 1, 500),
        bought('high', 2, 2000),
        bought('low again', 3, 1000, { quantity: 2000 }),
        bought('high again', 4, 4000, { quantity: 2000 }),
        bought('newest', 5, 700),
      ),
    ).toEqual(['newest', 'low again', 'high again'])
  })

  it('count a discounted purchase with its paid price', () => {
    const discount = { priceBeforeDiscount: -2000 }
    expect(threeOf(bought('plain', 1, 1000), bought('discounted', 2, 800, discount))).toEqual([
      'discounted',
      'discounted',
      'plain',
    ])
  })

  it('are all of the one purchase there is, and missing with none', () => {
    expect(threeOf(bought('only', 1, 1000))).toEqual(['only', 'only', 'only'])
    expect(threeOf()).toBeUndefined()
    expect(threeOf(bought('no quantity', 1, 1000, { quantity: null }))).toBeUndefined()
  })
})

it('marks a purchase with each of the three that it is', () => {
  const { three } = priceHistoryOf([
    bought('highest', 1, 1800),
    bought('plain', 2, 1000),
    bought('newest', 3, 900),
  ])
  expect(marksOf('newest', three)).toEqual(['last', 'lowest'])
  expect(marksOf('highest', three)).toEqual(['highest'])
  expect(marksOf('plain', three)).toEqual([])
})
