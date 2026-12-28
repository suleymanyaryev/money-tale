import type { NewName } from '@/shared/names/new-name'
import type { QuantityOrNone, UnitAndSize } from '@/shared/quantity/quantity'
import type { Named } from '@/shared/names/named'
import { filledByName, type FillLists } from './filled-by-name'
import type { Product } from './read-pieces'
import { byName, newName, newNameRefusal } from './typed-name'

interface Lists extends FillLists {
  items: Named[]
  products: Product[]
}

/** What the row has, which decides what its cells take and what a pick fills. */
export interface RowValues extends Pick<QuantityOrNone, 'quantity' | 'unitId'> {
  saved: boolean
  itemId: string | null
  productId: string | null
  categoryId: string | null
  walletId?: string
  /** Of a saved row, whether its rate was typed. */
  rateTyped?: boolean
}

type PickedChange = Partial<UnitAndSize> & {
  itemId: string | null
  productId?: string | null
  categoryId?: string
  newNames?: NewName[]
}

/**
 * A pick replaces nothing that the row has but the item and a product of another item. A name of no
 * product and no item is a new item.
 */
export function readItem(
  typed: string,
  lists: Lists,
  row: RowValues,
): { ok: true; change: PickedChange; unitFilled?: boolean } | { ok: false; reason: string } {
  if (!typed) {
    return { ok: true, change: { itemId: null, productId: null } }
  }
  const product = byName(lists.products, typed)
  const known = product?.itemId ?? byName(lists.items, typed)?.id
  const refusal = known ? undefined : newNameRefusal('item', typed)
  if (refusal) {
    return { ok: false, reason: refusal }
  }
  const made = known ? undefined : newName('item', typed)
  const itemId = known ?? made!.id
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
      ...(made && { newNames: [made] }),
      ...(product ? { productId: product.id } : leavesProduct && { productId: null }),
      // An income category would turn the sign of a saved amount.
      ...(!row.saved && row.categoryId === null && category && { categoryId: category.categoryId }),
      ...filledUnit,
    },
    ...(filledUnit && { unitFilled: true }),
  }
}
