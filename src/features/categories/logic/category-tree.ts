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
  parentId: string | null
  icon: CategoryIconName
  color: CategoryColor | null
  archived: number
}

/** A category with the colour it is shown in: its own, or its parent's. */
export interface TreeRow extends CategoryRow {
  color: CategoryColor
}

/** Whether a transaction has the category, 1 or 0. */
export interface CategoryUses {
  hasTransactions: number
}

/** Undefined when the category can be deleted. */
export function whyNotDelete(
  category: CategoryRow,
  rows: CategoryRow[],
  { hasTransactions }: CategoryUses,
) {
  if (rows.some(({ parentId }) => parentId === category.id)) {
    return 'Cannot be deleted while it has categories under it.'
  }
  return hasTransactions
    ? 'Cannot be deleted while it has transactions. Merge it into another category.'
    : undefined
}

export function categoryTree(rows: CategoryRow[], kind: CategoryKind) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const parentOf = (row: CategoryRow) => (row.parentId ? byId.get(row.parentId)! : undefined)

  const ordered = rows
    .filter((row) => row.kind === kind)
    .toSorted(
      (a, b) =>
        compareNames((parentOf(a) ?? a).name, (parentOf(b) ?? b).name) ||
        Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)) ||
        compareNames(a.name, b.name),
    )
    .map((row): TreeRow => ({ ...row, color: (parentOf(row) ?? row).color! }))

  return {
    shown: ordered.filter(({ archived }) => !archived),
    archived: ordered.filter(({ archived }) => archived),
  }
}
