import type { QuantityOrNone, UnitAndSize } from '@/shared/quantity/quantity'
import { filledByName, type FillLists } from './filled-by-name'
import type { Product } from './read-pieces'

interface Lists extends FillLists {
  items: { id: string; name: string }[]
  products: Product[]
}

/** What the row has, which decides what its cells take and what a pick fills. */
export interface RowValues extends Pick<QuantityOrNone, 'quantity' | 'unitId'> {
  saved: boolean
  itemId: string | null
  productId: string | null
  categoryId: string | null
  /** Of a saved row, whether its rate was typed. */
  rateTyped?: boolean
}

type PickedChange = Partial<UnitAndSize> & {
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
  const { category, unit } = filledByName(itemId, product, lists)
  const filledUnit = takesUnit ? unit?.values : undefined
  return {
    ok: true,
    change: {
      itemId,
      ...(product ? { productId: product.id } : leavesProduct && { productId: null }),
      // An income category would turn the sign of a saved amount.
      ...(!row.saved && row.categoryId === null && category && { categoryId: category.categoryId }),
      ...filledUnit,
    },
    ...(filledUnit && { unitFilled: true }),
  }
}
