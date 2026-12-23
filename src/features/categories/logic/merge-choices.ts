import { categoryChoices } from './category-choices'
import type { CategoryRow } from './category-tree'

export function mergeChoices(rows: CategoryRow[], chosenId: string) {
  const chosen = rows.find(({ id }) => id === chosenId)!
  return categoryChoices(rows, chosen.kind).filter(({ id }) => id !== chosenId)
}
