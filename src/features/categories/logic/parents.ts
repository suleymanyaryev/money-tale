import { categoryKinds, categoryTree, type CategoryKind, type CategoryRow } from './category-tree'

export function parentChoices(
  rows: CategoryRow[],
  { kind, exceptId }: { kind?: CategoryKind; exceptId?: string } = {},
) {
  return categoryKinds
    .filter((groupKind) => !kind || groupKind === kind)
    .map((groupKind) => ({
      kind: groupKind,
      parents: categoryTree(rows, groupKind).shown.filter(
        ({ id, parent_id }) => !parent_id && id !== exceptId,
      ),
    }))
    .filter(({ parents }) => parents.length > 0)
}

/** A new category starts in the group of the chosen one, or stays in that of the new form already open. */
export function newCategoryParent(
  rows: CategoryRow[],
  chosenId: string | undefined,
  openParent: string | undefined,
) {
  if (chosenId === 'new') {
    return openParent
  }
  const chosen = rows.find(({ id }) => id === chosenId)
  return chosen && !chosen.archived ? (chosen.parent_id ?? chosen.id) : undefined
}
