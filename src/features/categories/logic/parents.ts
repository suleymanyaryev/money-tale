import { categoryTree, type CategoryKind, type CategoryRow } from './category-tree'

const kinds: CategoryKind[] = ['expense', 'income']

/** The active top-level categories a category can go under, by kind, as the form offers them. */
export function parentChoices(
  rows: CategoryRow[],
  { kind, exceptId }: { kind?: CategoryKind; exceptId?: string } = {},
) {
  return kinds
    .filter((own) => !kind || own === kind)
    .map((own) => ({
      kind: own,
      parents: categoryTree(rows, own).shown.filter(
        ({ id, parent_id }) => !parent_id && id !== exceptId,
      ),
    }))
    .filter(({ parents }) => parents.length > 0)
}

/** A new category starts in the group of the chosen one, if that is in the list. */
export function newCategoryParent(rows: CategoryRow[], chosenId: string | undefined) {
  const chosen = rows.find(({ id }) => id === chosenId)
  return chosen && !chosen.archived ? (chosen.parent_id ?? chosen.id) : undefined
}
