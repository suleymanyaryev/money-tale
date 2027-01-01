import { comparePrices } from '@/shared/quantity/quantity'
import type { PricedPurchase } from './priced-purchase'

export const priceMarks = ['last', 'lowest', 'highest'] as const
export type PriceMark = (typeof priceMarks)[number]

/** The purchases with the last, the lowest and the highest price. */
export type ThreePrices = Record<PriceMark, PricedPurchase>

/** `rows` come newest first, so the newest wins a tie. Undefined with no rows. */
export function threePricesOf(rows: PricedPurchase[]): ThreePrices | undefined {
  const last = rows[0]
  if (!last) {
    return undefined
  }
  let lowest = last
  let highest = last
  for (const row of rows) {
    if (comparePrices(row.exact, lowest.exact) < 0) {
      lowest = row
    }
    if (comparePrices(row.exact, highest.exact) > 0) {
      highest = row
    }
  }
  return { last, lowest, highest }
}

export const marksOf = (id: string, three: ThreePrices | undefined) =>
  priceMarks.filter((mark) => three?.[mark].id === id)
