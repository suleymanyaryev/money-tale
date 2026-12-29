import { compareNames } from '@/shared/names/compare-names'

export interface ItemRow {
  id: string
  name: string
  parentId: string | null
}

/** Whether a transaction and whether a product has the item, each 1 or 0. */
export interface ItemUses {
  hasTransactions: number
  hasProducts: number
}

/** Undefined when the item can be deleted. */
export function whyNotDelete(
  item: ItemRow,
  rows: ItemRow[],
  { hasTransactions, hasProducts }: ItemUses,
) {
  if (rows.some(({ parentId }) => parentId === item.id)) {
    return 'Cannot be deleted while it has items under it.'
  }
  if (hasTransactions) {
    return 'Cannot be deleted while it has transactions. Merge it into another item.'
  }
  return hasProducts
    ? 'Cannot be deleted while it has products. Move or merge them first.'
    : undefined
}

export function itemTree(rows: ItemRow[]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const parentOf = (row: ItemRow) => (row.parentId ? byId.get(row.parentId)! : undefined)

  return rows.toSorted(
    (a, b) =>
      compareNames((parentOf(a) ?? a).name, (parentOf(b) ?? b).name) ||
      Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)) ||
      compareNames(a.name, b.name),
  )
}

export function parentChoices(rows: ItemRow[], exceptId: string) {
  return itemTree(rows).filter(({ id, parentId }) => !parentId && id !== exceptId)
}

export function mergeChoices(rows: ItemRow[], chosenId: string) {
  const names = new Map(rows.map(({ id, name }) => [id, name]))
  return itemTree(rows)
    .filter(({ id }) => id !== chosenId)
    .map(({ id, name, parentId }) => ({
      id,
      label: parentId ? `${names.get(parentId)} / ${name}` : name,
    }))
}
