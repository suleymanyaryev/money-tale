export interface ItemValues {
  name: string
  /** Empty for the top level. */
  parentId: string
}

export interface ItemDraft {
  name: string
  parentId: string | null
}

export type ItemFormResult =
  { ok: true; draft: ItemDraft } | { ok: false; errors: { name?: string } }

export function checkItemForm(values: ItemValues): ItemFormResult {
  const name = values.name.trim()
  if (!name) {
    return { ok: false, errors: { name: 'Type a name.' } }
  }
  // The words of `src/db`, which refuses it too.
  if (name.includes('_')) {
    return { ok: false, errors: { name: 'An item name cannot have _ in it. Use a space.' } }
  }
  return { ok: true, draft: { name, parentId: values.parentId || null } }
}
