import { contentOf } from '@/shared/quantity/quantity'
import { none } from './narrowing'
import type { CountedPurchase } from './purchase'

/** What the address holds as `per` for a comparable unit. */
export const perInAddress = (unitId: string | null) => unitId ?? none

/**
 * The comparable units of purchases that come newest first, in the order of their newest purchase,
 * and the purchases of the one that the address names. When it names none of them, of the first.
 */
export function groupedBy(chosen: string | undefined, purchases: CountedPurchase[]) {
  const groups = [...new Set(purchases.map((purchase) => contentOf(purchase).of))]
  // "No unit" is null, so what is looked for is its place and not itself.
  const place = Math.max(
    0,
    groups.findIndex((unitId) => perInAddress(unitId) === chosen),
  )
  const comparableUnitId = groups[place] ?? null
  return {
    groups,
    comparableUnitId,
    ofGroup: purchases.filter((purchase) => contentOf(purchase).of === comparableUnitId),
  }
}
