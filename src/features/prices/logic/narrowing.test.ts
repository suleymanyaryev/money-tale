import { describe, expect, it } from 'vitest'
import { priceHistoryOf } from './price-history'
import type { Purchase } from './purchase'
import { barePurchase } from './purchase-fixture'

const pepsi = { productId: 'pepsi', productName: 'Pepsi 0.5l' }
const coke = { productId: 'coke', productName: 'Coca-Cola 1l' }
const kamil = { shopId: 'kamil', shopName: 'Kamil market' }
const gaya = { shopId: 'gaya', shopName: 'Ak gaya' }

/** The later in the month, the newer. */
const bought = (day: number, extra: Partial<Purchase>): Purchase => ({
  ...barePurchase,
  id: `day ${day}`,
  date: `2026-12-${day}`,
  unitId: 'l',
  ...extra,
})
const purchases = [
  bought(17, { ...pepsi, ...kamil }),
  bought(16, { ...coke, ...kamil }),
  bought(15, { ...pepsi, ...gaya }),
  bought(14, kamil),
  bought(13, coke),
  bought(12, { quantity: null, ...pepsi, ...kamil }),
  bought(11, { quantity: null, ...coke }),
]

const listed = (search: Parameters<typeof priceHistoryOf>[1], from = purchases) =>
  priceHistoryOf(from, search).rows.map(({ id }) => id)
function labels(from: Purchase[]) {
  const { product, shop } = priceHistoryOf(from).choices
  return [product.map(({ label }) => label), shop.map(({ label }) => label)]
}

describe('the choices', () => {
  it('are all, the names by alphabet, and none', () => {
    expect(priceHistoryOf(purchases).choices).toEqual({
      product: [
        { value: '', label: 'All products' },
        { value: 'coke', label: 'Coca-Cola 1l' },
        { value: 'pepsi', label: 'Pepsi 0.5l' },
        { value: 'none', label: 'No product' },
      ],
      shop: [
        { value: '', label: 'All shops' },
        { value: 'gaya', label: 'Ak gaya' },
        { value: 'kamil', label: 'Kamil market' },
        { value: 'none', label: 'No shop' },
      ],
    })
  })

  it('have no "No product" and no "No shop" when every purchase has one', () => {
    expect(labels(purchases.slice(0, 3))).toEqual([
      ['All products', 'Coca-Cola 1l', 'Pepsi 0.5l'],
      ['All shops', 'Ak gaya', 'Kamil market'],
    ])
  })

  it('leave out what was only bought with no quantity', () => {
    const missing = bought(18, { quantity: null, ...coke, ...gaya })
    const noneMissing = bought(18, { quantity: null })
    expect(labels([purchases[0]!, missing, noneMissing])).toEqual([
      ['All products', 'Pepsi 0.5l'],
      ['All shops', 'Kamil market'],
    ])
  })

  it('are empty with no product and no shop to offer', () => {
    expect(labels([bought(10, kamil)])).toEqual([[], ['All shops', 'Kamil market']])
    expect(labels([bought(10, pepsi)])).toEqual([['All products', 'Pepsi 0.5l'], []])
    expect(labels([])).toEqual([[], []])
  })

  it('do not shrink when the other is chosen', () => {
    const { choices } = priceHistoryOf(purchases)
    expect(priceHistoryOf(purchases, { product: 'pepsi' }).choices).toEqual(choices)
    expect(priceHistoryOf(purchases, { shop: 'gaya' }).choices).toEqual(choices)
  })
})

describe('the purchases left', () => {
  it.each([
    [{ product: 'pepsi' }, ['day 17', 'day 15'], 1],
    [{ product: 'none' }, ['day 14'], 0],
    [{ shop: 'kamil' }, ['day 17', 'day 16', 'day 14'], 1],
    [{ shop: 'none' }, ['day 13'], 1],
    [{ product: 'coke', shop: 'kamil' }, ['day 16'], 0],
    [{ product: 'coke', shop: 'gaya' }, [], 0],
  ])('by %o match it, also in the count of those with no quantity', (search, ids, missing) => {
    const { rows, withoutQuantity, narrowing } = priceHistoryOf(purchases, search)
    expect(rows.map(({ id }) => id)).toEqual(ids)
    expect(withoutQuantity).toBe(missing)
    expect(narrowing).toEqual(search)
  })

  it('are of the comparable unit of the newest one left', () => {
    const mixed = [
      bought(17, { unitId: 'kg', ...kamil }),
      bought(16, { unitId: 'pack', ...gaya }),
      bought(15, { unitId: 'kg', ...gaya }),
      bought(14, { unitId: 'pack', ...gaya }),
    ]
    expect(priceHistoryOf(mixed).comparableUnitId).toBe('kg')
    expect(priceHistoryOf(mixed, { shop: 'gaya' }).comparableUnitId).toBe('pack')
    expect(listed({ shop: 'gaya' }, mixed)).toEqual(['day 16', 'day 14'])
  })
})

describe('a choice that names no purchase with a quantity', () => {
  it('is ignored, and the other still counts', () => {
    const { rows, narrowing } = priceHistoryOf(purchases, { product: 'merged', shop: 'gaya' })
    expect(rows.map(({ id }) => id)).toEqual(['day 15'])
    expect(narrowing).toEqual({ shop: 'gaya' })
    expect(listed({ product: 'merged', shop: 'gone' })).toHaveLength(5)
  })

  it('is ignored when it is "none" and there is none', () => {
    const all = purchases.slice(0, 3)
    expect(listed({ product: 'none', shop: 'none' }, all)).toHaveLength(3)
  })
})
