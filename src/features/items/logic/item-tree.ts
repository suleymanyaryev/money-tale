import { compareNames } from '@/shared/names/compare-names'

export interface ItemRow {
  id: string
  name: string
  parentId: string | null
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
