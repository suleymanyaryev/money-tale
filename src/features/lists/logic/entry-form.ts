import { whyNotDate } from '@/shared/date/calendar-date'
import { whyNotUnitName } from '@/shared/quantity/quantity'

export interface EntryValues {
  name: string
  /** Only an event has dates. Empty for none. */
  startDate: string
  endDate: string
}

export interface EntryDraft {
  name: string
  startDate: string | null
  endDate: string | null
}

export type EntryFormResult =
  | { ok: true; draft: EntryDraft }
  | { ok: false; errors: Partial<Record<keyof EntryValues, string>> }

export function checkEntryForm(values: EntryValues): EntryFormResult {
  const name = values.name.trim()
  if (!name) {
    return { ok: false, errors: { name: 'Type a name.' } }
  }
  if (name.includes('_')) {
    return { ok: false, errors: { name: 'A name cannot have _ in it. Use a space.' } }
  }
  const { startDate, endDate } = values
  const errors = {
    startDate: startDate ? whyNotDate(startDate) : undefined,
    endDate: endDate ? whyNotDate(endDate) : undefined,
  }
  if (errors.startDate || errors.endDate) {
    return { ok: false, errors }
  }
  return startDate && endDate && endDate < startDate
    ? { ok: false, errors: { endDate: 'The end cannot be before the start.' } }
    : { ok: true, draft: { name, startDate: startDate || null, endDate: endDate || null } }
}

export function checkUnitForm(values: EntryValues): EntryFormResult {
  const name = values.name.trim()
  const refused = name ? whyNotUnitName(name) : 'Type a name.'
  return refused
    ? { ok: false, errors: { name: refused } }
    : { ok: true, draft: { name, startDate: null, endDate: null } }
}
