import type { Narrowing } from './narrowing'

/** What the address of the page holds. */
export interface PricesSearch extends Narrowing {
  /** The id of the item. With none the page says that the item is gone. */
  item?: string
  /** The id of the comparable unit, or `none` for "no unit". With none that fits, that of the newest purchase. */
  per?: string
}

const text = (value: unknown) => (typeof value === 'string' ? value : undefined)

/** What cannot be read is undefined and not left out: the router keeps what is left out. */
export const readSearch = ({
  item,
  product,
  shop,
  per,
}: Record<string, unknown>): PricesSearch => ({
  item: text(item),
  product: text(product),
  shop: text(shop),
  per: text(per),
})
