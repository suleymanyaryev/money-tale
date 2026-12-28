import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import { compareNames } from '@/shared/names/compare-names'

export const kindTitles = { expense: 'Expense', income: 'Income' }

export type CategoryKind = keyof typeof kindTitles

export const categoryKinds = Object.keys(kindTitles) as CategoryKind[]

export interface CategoryRow {
  id: string
  name: string
  kind: CategoryKind
  parent_id: string | null
  icon: CategoryIconName
  color: CategoryColor | null
  archived: number
}

/** A category with the colour it is shown in: its own, or its parent's. */
export interface TreeRow extends CategoryRow {
  color: CategoryColor
}

export function categoryTree(rows: CategoryRow[], kind: CategoryKind) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const parentOf = (row: CategoryRow) => (row.parent_id ? byId.get(row.parent_id)! : undefined)

  const ordered = rows
    .filter((row) => row.kind === kind)
    .toSorted(
      (a, b) =>
        compareNames((parentOf(a) ?? a).name, (parentOf(b) ?? b).name) ||
        Number(Boolean(a.parent_id)) - Number(Boolean(b.parent_id)) ||
        compareNames(a.name, b.name),
    )
    .map((row): TreeRow => ({ ...row, color: (parentOf(row) ?? row).color! }))

  return {
    shown: ordered.filter(({ archived }) => !archived),
    archived: ordered.filter(({ archived }) => archived),
  }
}
