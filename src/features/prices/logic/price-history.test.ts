import { describe, expect, it } from 'vitest'
import { priceHistoryOf } from './price-history'
import type { Purchase } from './purchase'
import { barePurchase } from './purchase-fixture'
import { groupText } from './purchase-texts'

const bought = (id: string, extra: Partial<Purchase> = {}): Purchase => ({
  ...barePurchase,
  id,
  ...extra,
})
const kg = { unitId: 'kg' }
const pack = { unitId: 'pack' }
const packOf40 = { unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'item' }
const halfLitre = { unitId: 'bottle', sizeQuantity: 500, sizeUnitId: 'l' }

const listed = (...purchases: Purchase[]) => priceHistoryOf(purchases).rows.map(({ id }) => id)
/** The unit of the prices, and the price of the one purchase. */
function priceOf(extra: Partial<Purchase>) {
  const { comparableUnitId, rows } = priceHistoryOf([bought('one', extra)])
  return [comparableUnitId, rows[0]!.price]
}

describe('the price of a purchase', () => {
  it.each([
    ['2 packs of 40 for 300', { amount: -30_000, quantity: 2000, ...packOf40 }, 'item', 375],
    ['1.21 kg for 6.05', { amount: -605, quantity: 1210, ...kg }, 'kg', 500],
    ['500 g for 3', { amount: -300, quantity: 500_000, unitId: 'g' }, 'kg', 600],
    ['4 bottles of 0.5 l for 20', { amount: -2000, quantity: 4000, ...halfLitre }, 'l', 1000],
    ['330 ml for 3.30', { amount: -330, quantity: 330_000, unitId: 'ml' }, 'l', 1000],
    ['2 packs with no size for 24', { amount: -2400, quantity: 2000, ...pack }, 'pack', 1200],
    ['2 with no unit for 6', { amount: -600, quantity: 2000 }, null, 300],
  ])('for %s is per what was bought', (_name, extra, per, price) => {
    expect(priceOf(extra)).toEqual([per, price])
  })

  it('is in the main currency by its own rate, rounded as the total of a search rounds it', () => {
    expect(priceOf({ amount: -200, rate: 19.5, quantity: 2000, ...kg })).toEqual(['kg', 1950])
    // 0.33 at 19.5 is 6.435, which a total counts as 6.44.
    expect(priceOf({ amount: -33, rate: 19.5, quantity: 100, ...kg })).toEqual(['kg', 6440])
  })

  it('has the price before the discount beside it, worked out the same way', () => {
    const discounted = { amount: -200, priceBeforeDiscount: -240, rate: 19.5, quantity: 2000 }
    const [row] = priceHistoryOf([bought('one', discounted)]).rows
    expect(row).toMatchObject({ price: 1950, fullPrice: 2340 })
  })

  it('has none before a discount when there was none', () => {
    expect(priceHistoryOf([bought('one')]).rows[0]).not.toHaveProperty('fullPrice')
  })
})

describe('the purchases listed', () => {
  it('come newest first, by date and then by time of entry', () => {
    expect(
      listed(
        bought('old, entered last', { date: '2026-12-01', createdAt: '2026-12-13T10:00:00.000Z' }),
        bought('first', { date: '2026-12-12', createdAt: '2026-12-12T10:00:00.000Z' }),
        bought('second', { date: '2026-12-12', createdAt: '2026-12-12T11:00:00.000Z' }),
        bought('before', { date: '2026-12-02', createdAt: '2026-12-10T10:00:00.000Z' }),
      ),
    ).toEqual(['second', 'first', 'before', 'old, entered last'])
  })

  it('are those of the comparable unit of the newest', () => {
    const purchases = [
      bought('ml', { date: '2026-12-01', unitId: 'ml' }),
      bought('pack', { date: '2026-12-02', ...pack }),
      bought('no unit', { date: '2026-12-03' }),
      bought('bottle', { date: '2026-12-04', ...halfLitre }),
    ]
    expect(listed(...purchases)).toEqual(['bottle', 'ml'])
    expect(listed(...purchases.slice(0, 3))).toEqual(['no unit'])
    expect(listed(...purchases.slice(0, 2))).toEqual(['pack'])
  })

  it('leave out those with no quantity, which are counted', () => {
    const newest = bought('newest', { date: '2026-12-17', quantity: null, ...pack })
    const history = priceHistoryOf([newest, bought('kg', kg), bought('free', { quantity: null })])
    expect(history).toMatchObject({
      comparableUnitId: 'kg',
      rows: [{ id: 'kg' }],
      withoutQuantity: 2,
    })
  })

  it('are none for an item never bought', () => {
    expect(priceHistoryOf([])).toMatchObject({
      groups: [],
      comparableUnitId: null,
      rows: [],
      withoutQuantity: 0,
    })
  })
})

describe('the groups', () => {
  const purchases = [
    bought('ml', { date: '2026-12-01', unitId: 'ml' }),
    bought('no unit', { date: '2026-12-02' }),
    bought('pack', { date: '2026-12-03', amount: -1200, ...pack }),
    bought('potato', { date: '2026-12-04', amount: -605, quantity: 1210, ...kg }),
    bought('bottle', { date: '2026-12-05', ...halfLitre }),
    bought('none counted', { date: '2026-12-06', quantity: null, unitId: 'sack' }),
  ]

  it('are one per comparable unit, by their newest purchase, and open on the first', () => {
    expect(priceHistoryOf(purchases)).toMatchObject({
      groups: ['l', 'kg', 'pack', null],
      comparableUnitId: 'l',
    })
  })

  it.each([
    ['kg', 'kg', [{ id: 'potato', price: 500 }]],
    ['pack', 'pack', [{ id: 'pack', price: 1200 }]],
    ['none', null, [{ id: 'no unit', price: 1000 }]],
  ])('show only the purchases of the chosen one: %s', (chosen, per, rows) => {
    const history = priceHistoryOf(purchases, { per: chosen })
    expect(history).toMatchObject({ comparableUnitId: per, rows })
    expect(history.groups).toHaveLength(4)
  })

  it.each(['g', 'sack', ''])('open on the first when the chosen one is not there: "%s"', (per) => {
    expect(priceHistoryOf(purchases, { per })).toMatchObject({ comparableUnitId: 'l' })
  })

  it('open on the first when "no unit" is chosen and nothing was bought so', () => {
    expect(priceHistoryOf([bought('kg', kg)], { per: 'none' })).toMatchObject({
      comparableUnitId: 'kg',
    })
  })

  it('do not change how many have no quantity', () => {
    expect(priceHistoryOf(purchases, { per: 'kg' }).withoutQuantity).toBe(1)
  })

  it('are those of the purchases a picker leaves, and open on the first when the chosen one is gone', () => {
    const narrowable = [
      bought('ours', { date: '2026-12-03', shopId: 'gaya', ...kg }),
      bought('theirs', { date: '2026-12-02', shopId: 'kamil', ...pack }),
      bought('older', { date: '2026-12-01', shopId: 'gaya' }),
    ]
    const shown = (shop: string) => priceHistoryOf(narrowable, { shop, per: 'pack' })
    expect(shown('gaya')).toMatchObject({
      groups: ['kg', null],
      comparableUnitId: 'kg',
      rows: [{ id: 'ours' }],
    })
    expect(shown('kamil')).toMatchObject({ groups: ['pack'], comparableUnitId: 'pack' })
  })

  it('are named after their unit', () => {
    const units = [{ id: 'some-id', name: 'bottle' }]
    expect(groupText('some-id', units)).toBe('per bottle')
    expect(groupText(null, units)).toBe('no unit')
  })
})
