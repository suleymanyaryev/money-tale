import { countText } from '@/shared/lib/count-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { Unit } from '@/shared/quantity/quantity'
import type { Purchase } from './purchase'

/** What stands after a price: `TMT/l`, or `TMT` with no unit. */
export function priceUnitText(unitId: string | null, units: Unit[], currency: CurrencyCode) {
  const unit = units.find(({ id }) => id === unitId)
  return unit ? `${currency}/${unit.name}` : currency
}

/** `per l`, or `no unit` */
export function groupText(unitId: string | null, units: Unit[]) {
  const unit = units.find(({ id }) => id === unitId)
  return unit ? `per ${unit.name}` : 'no unit'
}

/** `Kamil market · Pepsi 1.5l` */
export const boughtText = ({ shopName, productName }: Pick<Purchase, 'shopName' | 'productName'>) =>
  [shopName ?? 'No shop', productName].filter(Boolean).join(' · ')

/** The same after the item, on the page of a parent: `Cola · Kamil market · Pepsi 1.5l` */
export const itemBoughtText = (purchase: Pick<Purchase, 'itemName' | 'shopName' | 'productName'>) =>
  [purchase.itemName, boughtText(purchase)].filter(Boolean).join(' · ')

export const withoutQuantityText = (count: number) =>
  count === 1
    ? '1 purchase with no quantity isn’t shown.'
    : `${countText(count)} purchases with no quantity aren’t shown.`
