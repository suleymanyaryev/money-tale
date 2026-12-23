import { categoryTree, type CategoryKind, type CategoryRow } from './category-tree'
import type { StoredCategory } from './own-categories'

/** The active ones of the kind in the order of the list, a child named with its parent. */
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
