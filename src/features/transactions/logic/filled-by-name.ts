import type { Quantity, UnitAndSize } from '@/shared/quantity/quantity'
import type { Product } from './read-pieces'

export interface LastUsed {
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The category last used with each product, by product id. */
  lastProductCategories: Record<string, string>
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
}

export interface FillLists {
  categories: { id: string; archived?: number }[]
  units: { id: string }[]
  lastUsed?: LastUsed
}

type Source = 'product' | 'item'

export interface FilledByName {
  category?: { categoryId: string; source: Source }
  unit?: { values: { unitId: string } & Partial<UnitAndSize>; source: Source }
}

/** `itemId` is that of the product when there is one. */
export const filledByName = (
  itemId: string | null,
  product: Product | undefined,
  lists: FillLists,
): FilledByName => ({
  category: filledCategory(itemId, product, lists),
  unit: filledUnit(itemId, product, lists),
})

export const usualUnitWithSize = (
  { unitId, sizeQuantity }: Quantity,
  unit: FilledByName['unit'],
): FilledByName['unit'] =>
  sizeQuantity === null && unit?.values.sizeQuantity && unit.values.unitId === unitId
    ? unit
    : undefined

function filledCategory(
  itemId: string | null,
  product: Product | undefined,
  { categories, lastUsed }: FillLists,
): FilledByName['category'] {
  // The category last used may have been archived since.
  const active = (last: string | undefined) =>
    categories.find(({ id, archived }) => id === last && !archived)?.id
  const ofProduct = active(lastUsed?.lastProductCategories[product?.id ?? ''])
  if (ofProduct) {
    return { categoryId: ofProduct, source: 'product' }
  }
  const ofItem = active(lastUsed?.lastCategories[itemId ?? ''])
  return ofItem ? { categoryId: ofItem, source: 'item' } : undefined
}

function filledUnit(
  itemId: string | null,
  product: Product | undefined,
  { units, lastUsed }: FillLists,
): FilledByName['unit'] {
  // The unit of a product comes only from the product.
  if (product) {
    const { unitId, sizeQuantity, sizeUnitId } = product
    return unitId ? { values: { unitId, sizeQuantity, sizeUnitId }, source: 'product' } : undefined
  }
  // The unit last used with the item may be gone since.
  const last = units.find(({ id }) => itemId && id === lastUsed?.lastUnits[itemId])
  return last && { values: { unitId: last.id }, source: 'item' }
}
