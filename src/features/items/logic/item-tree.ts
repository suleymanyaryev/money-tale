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

export function parentChoices(rows: ItemRow[], exceptId?: string) {
  return itemTree(rows).filter(({ id, parentId }) => !parentId && id !== exceptId)
}

/**
 * What the pane shows: an item, "new" for the empty form, or nothing. The form of an item just added
 * stays until the list has the item. An item deleted in another tab is no longer shown.
 */
export function shownItem(
  rows: ItemRow[],
  chosenId: string | undefined,
  addedId: string | undefined,
): ItemRow | 'new' | undefined {
  const chosen = rows.find(({ id }) => id === chosenId)
  if (chosen) {
    return chosen
  }
  return chosenId === 'new' || (chosenId && chosenId === addedId) ? 'new' : undefined
}

/**
 * A new item starts in the family of the one shown. A top-level item with no children is no family
 * yet, and with the new form already open its parent stays.
 */
export function newItemParent(
  rows: ItemRow[],
  shown: ReturnType<typeof shownItem>,
  openParent: string | undefined,
) {
  if (shown === 'new') {
    return openParent
  }
  if (!shown || shown.parentId) {
    return shown?.parentId ?? undefined
  }
  return rows.some(({ parentId }) => parentId === shown.id) ? shown.id : undefined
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
