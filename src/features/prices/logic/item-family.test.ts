import { describe, expect, it } from 'vitest'
import { familyOf, purchasesOf } from './item-family'
import { priceHistoryOf } from './price-history'
import type { Purchase } from './purchase'
import { barePurchase } from './purchase-fixture'

const beverage = { id: 'beverage', name: 'Beverage', parentId: null }
const cola = { id: 'cola', name: 'Cola', parentId: 'beverage' }
const juice = { id: 'juice', name: 'Juice', parentId: 'beverage' }
const potato = { id: 'potato', name: 'Potato', parentId: null }
const items = [cola, potato, beverage, juice]

/** The later in the month, the newer. */
const bought = (day: number, itemId: string, extra: Partial<Purchase> = {}): Purchase => ({
  ...barePurchase,
  id: `day ${day}`,
  date: `2026-12-${day}`,
  unitId: 'l',
  itemId,
  ...extra,
})

describe('the family of an item', () => {
  it('is a parent with its children', () => {
    expect(familyOf(items, 'beverage')).toEqual({
      item: beverage,
      parentName: undefined,
      members: [beverage, cola, juice],
    })
  })

  it('is a child alone, with the name of its parent', () => {
    expect(familyOf(items, 'cola')).toEqual({
      item: cola,
      parentName: 'Beverage',
      members: [cola],
    })
  })

  it('is an item with no parent and no children alone', () => {
    expect(familyOf(items, 'potato')).toEqual({
      item: potato,
      parentName: undefined,
      members: [potato],
    })
  })

  it.each(['gone', undefined])('is none for %s', (id) => {
    expect(familyOf(items, id)).toBeUndefined()
  })
})

describe('the purchases of a parent', () => {
  const pepsi = { productId: 'pepsi', productName: 'Pepsi 0.5l' }
  const nectar = { productId: 'nectar', productName: 'Apple nectar' }
  const purchases = [
    bought(17, 'cola', { ...pepsi, amount: -900, shopId: 'kamil', shopName: 'Kamil market' }),
    bought(16, 'beverage', { amount: -500 }),
    bought(15, 'juice', { ...nectar, shopId: 'gaya', shopName: 'Ak gaya' }),
    bought(14, 'juice', { unitId: 'pack' }),
    bought(13, 'cola', { quantity: null }),
  ]
  const history = (search = {}) =>
    priceHistoryOf(purchasesOf(purchases, [beverage, cola, juice]), search)

  it('are one list with its own, each with the name of its item', () => {
    const { comparableUnitId, rows, withoutQuantity } = history()
    expect(rows.map(({ id, itemName }) => [id, itemName])).toEqual([
      ['day 17', 'Cola'],
      ['day 16', 'Beverage'],
      ['day 15', 'Juice'],
    ])
    expect(comparableUnitId).toBe('l')
    expect(withoutQuantity).toBe(1)
  })

  it('are grouped and compared together', () => {
    const { groups, three } = history()
    expect(groups).toEqual(['l', 'pack'])
    expect(three).toMatchObject({
      last: { itemName: 'Cola' },
      lowest: { itemName: 'Beverage' },
      highest: { itemName: 'Juice' },
    })
    expect(history({ per: 'pack' }).rows.map(({ id }) => id)).toEqual(['day 14'])
  })

  it('give the pickers the products and shops of them all', () => {
    const { product, shop } = history().choices
    expect(product.map(({ label }) => label)).toEqual([
      'All products',
      'Apple nectar',
      'Pepsi 0.5l',
      'No product',
    ])
    expect(shop.map(({ label }) => label)).toEqual([
      'All shops',
      'Ak gaya',
      'Kamil market',
      'No shop',
    ])
    expect(history({ product: 'nectar' }).rows.map(({ id }) => id)).toEqual(['day 15'])
  })

  it('leave out those of an item that is no longer under it', () => {
    expect(purchasesOf(purchases, [beverage, juice]).map(({ id }) => id)).toEqual([
      'day 16',
      'day 15',
      'day 14',
    ])
  })
})

it('gives the purchases of an item alone with no item name', () => {
  expect(purchasesOf([bought(17, 'cola'), bought(16, 'juice')], [cola])).toEqual([
    bought(17, 'cola'),
  ])
})
