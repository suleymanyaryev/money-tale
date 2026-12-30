import { compareNames } from '@/shared/names/compare-names'
import type { Compared } from './compared'
import { noCategory, parentItself } from './line-look'
import type { ReportRow } from './report'
import { sideOf, valueOn, type Side } from './side-of'

export interface CategoryLine extends Compared, Pick<ReportRow, 'categoryId' | 'icon' | 'color'> {
  /** One of a kind in the report. A parent and the line of what sits on it have the same category. */
  key: string
  /** Of the category, "No category", or "Food itself" for what sits on a parent. */
  name: string
}

export interface ParentLine extends CategoryLine {
  /** Empty where all of it sits on the parent itself. */
  children: CategoryLine[]
}

type Look = Pick<CategoryLine, 'key' | 'name' | 'categoryId' | 'icon' | 'color'>
interface Sums extends Look {
  now: number
  before: number
}
interface ParentSums extends Sums {
  children: Map<string, Sums>
}

function parentLook(row: ReportRow, side: Side): Look {
  const { categoryId, name, icon, color, parentId, parentName, parentIcon } = row
  if (parentId) {
    return { key: parentId, categoryId: parentId, name: parentName!, icon: parentIcon, color }
  }
  const none = noCategory(side)
  return { key: categoryId ?? none.key, categoryId, name: name ?? none.name, icon, color }
}

const childLook = ({ categoryId, name, icon, color, parentId }: ReportRow): Look =>
  parentId
    ? { key: categoryId!, categoryId, name: name!, icon, color }
    : { ...parentItself(categoryId!, name!), categoryId, icon, color }

/** Of the lines that a row counts in: its category under its parent, and the parent. */
export function keysOf(row: ReportRow, side: Side) {
  return [parentLook(row, side).key, childLook(row).key]
}

const sizeOf = ({ amount, before }: Compared) =>
  before === undefined ? amount : Math.abs(amount - before)

const bySize = (a: CategoryLine, b: CategoryLine) =>
  sizeOf(b) - sizeOf(a) || compareNames(a.name, b.name)

const isListed = ({ amount, before }: Compared) => amount !== 0 || Boolean(before)

/**
 * The categories of each side with an amount now or before, the largest change first, or the largest
 * amount where there is no comparison.
 */
export function categoryLinesOf(
  now: ReportRow[],
  before: ReportRow[],
  toSpan: (sum: number) => number | undefined,
) {
  const sides = {
    expense: new Map<string, ParentSums>(),
    income: new Map<string, ParentSums>(),
  }
  const count = (rows: ReportRow[], when: 'now' | 'before') => {
    for (const row of rows) {
      const side = sideOf(row)
      if (!side) {
        continue
      }
      const value = valueOn(side, row)
      const look = parentLook(row, side)
      const parent = sides[side].get(look.key) ?? {
        ...look,
        now: 0,
        before: 0,
        children: new Map<string, Sums>(),
      }
      sides[side].set(look.key, parent)
      const own = childLook(row)
      const child = parent.children.get(own.key) ?? { ...own, now: 0, before: 0 }
      parent.children.set(own.key, child)
      parent[when] += value
      child[when] += value
    }
  }
  count(now, 'now')
  count(before, 'before')

  const lineOf = ({ key, name, categoryId, icon, color, ...sums }: Sums): CategoryLine => ({
    key,
    name,
    categoryId,
    icon,
    color,
    amount: sums.now,
    before: toSpan(sums.before),
  })
  const linesOf = (parents: Map<string, ParentSums>) =>
    [...parents.values()]
      .map((parent): ParentLine => {
        const children = [...parent.children.values()]
          .map((child) => lineOf(child))
          .filter((child) => isListed(child))
          .toSorted(bySize)
        // What sits on a parent is told apart only beside a child.
        const hasChild = children.some(({ categoryId }) => categoryId !== parent.categoryId)
        return { ...lineOf(parent), children: hasChild ? children : [] }
      })
      .filter((line) => isListed(line) || line.children.length > 0)
      .toSorted(bySize)

  return { expense: linesOf(sides.expense), income: linesOf(sides.income) }
}
