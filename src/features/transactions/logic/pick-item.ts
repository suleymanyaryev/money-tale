import { lastUnitId, readCategory, type Product } from './quick-line'
import type { Quantity } from './read-quantity'

export interface LastUsed {
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The category last used with each product, by product id. */
  lastProductCategories: Record<string, string>
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
}

interface Lists {
  items: { id: string; name: string }[]
  products: Product[]
  categories: { id: string; archived?: number }[]
  units: { id: string; name: string }[]
  lastUsed?: LastUsed
}

/** What the row has, which decides what its cells take and what a pick fills. */
export interface RowValues {
  saved: boolean
  itemId: string | null
  productId: string | null
  categoryId: string | null
  quantity: number | null
  unitId: string | null
}

type PickedChange = Partial<Omit<Quantity, 'quantity'>> & {
  itemId: string | null
  productId?: string | null
  categoryId?: string
}

/** A pick replaces nothing that the row has but the item and a product of another item. */
export function readItem(
  typed: string,
  lists: Lists,
  row: RowValues,
): { ok: true; change: PickedChange; unitFilled?: boolean } | { ok: false; reason: string } {
  if (!typed) {
    return { ok: true, change: { itemId: null, productId: null } }
  }
  const named = <T extends { name: string }>(list: T[]) =>
    list.find(({ name }) => name.toLowerCase() === typed.toLowerCase())
  const product = named(lists.products)
  const itemId = product?.itemId ?? named(lists.items)?.id
  if (!itemId) {
    return {
      ok: false,
      reason: `No item or product “${typed}”. Pick one, or choose Create …`,
    }
  }
  const productBefore = lists.products.find(({ id }) => id === row.productId)
  const leavesProduct = row.productId !== null && productBefore?.itemId !== itemId
  // A saved row can store a unit only beside a quantity.
  const takesUnit = row.unitId === null && (!row.saved || row.quantity !== null)
  const unit = takesUnit ? usualUnit(itemId, product, lists) : {}
  return {
    ok: true,
    change: {
      itemId,
      ...(product ? { productId: product.id } : leavesProduct && { productId: null }),
      // An income category would turn the sign of a saved amount.
      ...(!row.saved && row.categoryId === null && usualCategory(itemId, product, lists)),
      ...unit,
    },
    ...(unit.unitId && { unitFilled: true }),
  }
}

function usualCategory(
  itemId: string,
  product: Product | undefined,
  { categories, lastUsed }: Lists,
) {
  const active = (last: string | undefined) =>
    categories.find(({ id, archived }) => id === last && !archived)?.id
  const { categoryId } = readCategory(
    undefined,
    active(lastUsed?.lastProductCategories[product?.id ?? '']),
    active(lastUsed?.lastCategories[itemId]),
  )
  return categoryId ? { categoryId } : {}
}

/** The unit of a product comes only from the product, as in the quick line. */
export function usualUnit(
  itemId: string | null,
  product: Product | undefined,
  { units, lastUsed }: Pick<Lists, 'units' | 'lastUsed'>,
): Partial<Omit<Quantity, 'quantity'>> {
  if (product) {
    const { unitId, sizeQuantity, sizeUnitId } = product
    return unitId ? { unitId, sizeQuantity, sizeUnitId } : {}
  }
  const unitId = lastUnitId(itemId, lastUsed?.lastUnits ?? {}, units)
  return unitId ? { unitId } : {}
}
