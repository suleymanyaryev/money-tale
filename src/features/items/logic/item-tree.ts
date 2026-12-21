export interface ItemRow {
  id: string
  name: string
  parentId: string | null
}

// Turkmen puts Ç, Ä, Ž, Ň, Ö, Ş, Ü and Ý where its alphabet does. Russian sorts as it should in it too.
const collator = new Intl.Collator('tk', { sensitivity: 'accent' })

export function itemTree(rows: ItemRow[]) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const parentOf = (row: ItemRow) => (row.parentId ? byId.get(row.parentId)! : undefined)

  return rows.toSorted(
    (a, b) =>
      collator.compare((parentOf(a) ?? a).name, (parentOf(b) ?? b).name) ||
      Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)) ||
      collator.compare(a.name, b.name),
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
