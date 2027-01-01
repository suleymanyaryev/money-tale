import { compareNames } from '@/shared/names/compare-names'
import { hasQuantity, type Purchase } from './purchase'

/** What the pickers are set to: an id, or `none`. Missing means all. */
export interface Narrowing {
  product?: string
  shop?: string
}

interface Choice {
  /** Empty for all. */
  value: string
  label: string
}

export interface Narrowed {
  /** Only what has a purchase: what the address holds may be merged, deleted or of another item. */
  narrowing: Narrowing
  /** Of each picker. Empty when it has nothing to offer. */
  choices: Record<keyof Narrowing, Choice[]>
}

/** What the address holds for no product, no shop and no unit. */
export const none = 'none'

const productOf = ({ productId }: Purchase) => productId ?? none
const shopOf = ({ shopId }: Purchase) => shopId ?? none

/** The names of the purchases by id, between "All" and "No". */
function choicesOf(names: Map<string, string | null>, all: string, no: string): Choice[] {
  const named = [...names]
    .filter(([value]) => value !== none)
    .map(([value, label]) => ({ value, label: label ?? '' }))
    .toSorted((a, b) => compareNames(a.label, b.label))
  if (named.length === 0) {
    return []
  }
  return [
    { value: '', label: all },
    ...named,
    ...(names.has(none) ? [{ value: none, label: no }] : []),
  ]
}

/** The purchases that both pickers leave, and the pickers. */
export function narrowed(purchases: Purchase[], { product, shop }: Narrowing) {
  const counted = purchases.filter(hasQuantity)
  const choices = {
    product: choicesOf(
      new Map(counted.map((one) => [productOf(one), one.productName])),
      'All products',
      'No product',
    ),
    shop: choicesOf(
      new Map(counted.map((one) => [shopOf(one), one.shopName])),
      'All shops',
      'No shop',
    ),
  }
  const offered = (field: keyof Narrowing, chosen?: string) =>
    chosen && choices[field].some(({ value }) => value === chosen) ? chosen : undefined
  const narrowing = { product: offered('product', product), shop: offered('shop', shop) }
  const left = purchases.filter(
    (one) =>
      (!narrowing.product || productOf(one) === narrowing.product) &&
      (!narrowing.shop || shopOf(one) === narrowing.shop),
  )
  return { left, narrowing, choices }
}
