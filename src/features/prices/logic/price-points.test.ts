import { describe, expect, it } from 'vitest'
import { priceHistoryOf } from './price-history'
import { timeAxisOf } from './price-points'
import type { Purchase } from './purchase'
import { barePurchase } from './purchase-fixture'

const today = '2026-12-18'
const bought = (id: string, date: string, extra: Partial<Purchase> = {}): Purchase => ({
  ...barePurchase,
  id,
  date,
  unitId: 'kg',
  ...extra,
})
const at = (hour: number) => ({ createdAt: `2026-12-20T${hour}:00:00.000Z` })
const pointsOf = (...purchases: Purchase[]) => priceHistoryOf(purchases).points
const axisOf = (...dates: string[]) =>
  timeAxisOf(pointsOf(...dates.map((date, index) => bought(String(index), date))), today)
const tickTexts = (...dates: string[]) => axisOf(...dates).ticks.map(({ text }) => text)
const day = Date.parse('2026-12-02') - Date.parse('2026-12-01')

describe('the points of the chart', () => {
  it('are the purchases listed, the oldest first, with the paid price', () => {
    const points = pointsOf(
      bought('new', '2026-12-12', {
        amount: -1200,
        priceBeforeDiscount: -1500,
        itemName: 'Potatoes',
        shopName: 'Kamil market',
        productName: 'Red potatoes',
      }),
      bought('old', '2026-12-01', { amount: -800 }),
      bought('a pack', '2026-12-05', { unitId: 'pack' }),
      bought('no quantity', '2026-12-06', { quantity: null }),
    )
    expect(points).toEqual([
      {
        id: 'old',
        date: '2026-12-01',
        time: Date.parse('2026-12-01'),
        price: 800,
        shopName: null,
        productName: null,
      },
      {
        id: 'new',
        date: '2026-12-12',
        time: Date.parse('2026-12-12'),
        price: 1200,
        itemName: 'Potatoes',
        shopName: 'Kamil market',
        productName: 'Red potatoes',
      },
    ])
  })

  it('stay on their day in the order they were entered', () => {
    const points = pointsOf(
      bought('third', '2026-12-10', at(13)),
      bought('first', '2026-12-10', at(11)),
      bought('next day', '2026-12-11', at(10)),
      bought('second', '2026-12-10', at(12)),
    )
    expect(points.map(({ id }) => id)).toEqual(['first', 'second', 'third', 'next day'])
    const times = points.map(({ time }) => time)
    expect(new Set(times).size).toBe(4)
    expect(times).toEqual(times.toSorted((a, b) => a - b))
    expect(times[2]).toBeLessThan(Date.parse('2026-12-11'))
  })

  it('are none with no purchase', () => {
    expect(pointsOf()).toEqual([])
  })
})

describe('the time axis', () => {
  it('goes from the first point to the last', () => {
    expect(axisOf('2026-10-05', '2026-12-10').domain).toEqual([
      Date.parse('2026-10-05'),
      Date.parse('2026-12-10'),
    ])
  })

  it('is a week or longer, with a shorter time in its middle', () => {
    expect(axisOf('2026-12-10').domain).toEqual([
      Date.parse('2026-12-10') - 3.5 * day,
      Date.parse('2026-12-10') + 3.5 * day,
    ])
  })

  it('names the months that start in it, with the year when one is not in this year', () => {
    expect(axisOf('2026-09-15', '2026-12-10').ticks).toEqual([
      { time: Date.parse('2026-10-01'), text: 'Oct' },
      { time: Date.parse('2026-11-01'), text: 'Nov' },
      { time: Date.parse('2026-12-01'), text: 'Dec' },
    ])
    expect(tickTexts('2025-12-01', '2026-01-20')).toEqual(['Dec 2025', 'Jan 2026'])
  })

  it('names the first and the last day when fewer than two months start in it', () => {
    expect(tickTexts('2026-11-28', '2026-12-10')).toEqual(['28 Nov', '10 Dec'])
    expect(tickTexts('2025-12-28', '2026-01-03')).toEqual(['28 Dec 2025', '3 Jan'])
    expect(tickTexts('2026-12-10', '2026-12-10')).toEqual(['10 Dec'])
  })
})
