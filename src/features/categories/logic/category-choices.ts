import { categoryTree, type CategoryKind, type CategoryRow } from './category-tree'
import type { StoredCategory } from './own-categories'

export function categoryChoices(rows: StoredCategory[], kind: CategoryKind) {
  const names = new Map(rows.map(({ id, name }) => [id, name]))
  return categoryTree(
    rows.filter((row): row is CategoryRow => row.kind === kind),
    kind,
  ).shown.map(({ id, name, parent_id }) => ({
    id,
    label: parent_id ? `${names.get(parent_id)} / ${name}` : name,
  }))
}
