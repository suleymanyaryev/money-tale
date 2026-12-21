export interface EntryValues {
  name: string
}

export type EntryFormResult =
  { ok: true; draft: { name: string } } | { ok: false; errors: { name?: string } }

export function checkEntryForm(values: EntryValues): EntryFormResult {
  const name = values.name.trim()
  return name ? { ok: true, draft: { name } } : { ok: false, errors: { name: 'Type a name.' } }
}
