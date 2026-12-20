import { categoryTree, type CategoryRow } from './category-tree'

export function mergeChoices(rows: CategoryRow[], chosenId: string) {
  const chosen = rows.find(({ id }) => id === chosenId)!
  const names = new Map(rows.map(({ id, name }) => [id, name]))
  return categoryTree(rows, chosen.kind)
    .shown.filter(({ id }) => id !== chosenId)
    .map(({ id, name, parent_id }) => ({
      id,
      label: parent_id ? `${names.get(parent_id)} / ${name}` : name,
    }))
}
