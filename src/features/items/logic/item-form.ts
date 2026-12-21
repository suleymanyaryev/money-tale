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
  return name
    ? { ok: true, draft: { name, parentId: values.parentId || null } }
    : { ok: false, errors: { name: 'Type a name.' } }
}
