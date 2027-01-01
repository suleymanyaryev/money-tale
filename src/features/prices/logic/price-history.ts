import { narrowed, type Narrowed } from './narrowing'
import { pricePointsOf, type PricePoint } from './price-points'
import { pricedPurchase, type PricedPurchase } from './priced-purchase'
import { byNewest, hasQuantity, type Purchase } from './purchase'
import { groupedBy } from './purchase-groups'
import type { PricesSearch } from './read-search'
import { threePricesOf, type ThreePrices } from './three-prices'

/** The page as data. */
export interface PriceHistory extends Narrowed {
  /** The comparable units the purchases were bought in, by their newest purchase. Null is "no unit". */
  groups: (string | null)[]
  /** The id of the comparable unit of every row. Null when they were bought with no unit. */
  comparableUnitId: string | null
  /** The newest first. */
  rows: PricedPurchase[]
  /** Of the rows. Missing when there are none. */
  three?: ThreePrices
  /** Of the rows, for the chart. The oldest first. */
  points: PricePoint[]
  /** How many purchases have no quantity, so no price to show. */
  withoutQuantity: number
}

export function priceHistoryOf(
  purchases: Purchase[],
  search: Omit<PricesSearch, 'item'> = {},
): PriceHistory {
  const { left, narrowing, choices } = narrowed(purchases, search)
  const counted = left.filter(hasQuantity).toSorted(byNewest)
  const { groups, comparableUnitId, ofGroup } = groupedBy(search.per, counted)
  const rows = ofGroup.map((purchase) => pricedPurchase(purchase))
  return {
    narrowing,
    choices,
    groups,
    comparableUnitId,
    rows,
    three: threePricesOf(rows),
    points: pricePointsOf(rows),
    withoutQuantity: left.length - counted.length,
  }
}
