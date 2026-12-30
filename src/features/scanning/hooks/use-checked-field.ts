import { useState } from 'react'
import type { Checked } from '../logic/advanced-settings'
import { draftField } from '../utils/draft-field'

/**
 * A field that saves what is typed as long as it is right. A refused text is not saved: it stays in
 * the field with its reason, also when the keyboard leaves.
 */
export function useCheckedField<T>(
  saved: string,
  read: (text: string) => Checked<T>,
  save: (value: T) => void,
) {
  const [draft, setDraft] = useState<string>()
  const checked = draft === undefined ? undefined : read(draft)
  const error = checked?.ok === false ? checked.reason : undefined
  const onType = (text: string) => {
    const typed = read(text)
    if (typed.ok) {
      save(typed.value)
    }
  }
  return {
    error,
    field: draftField({ draft, setDraft, saved, onType, isRefused: error !== undefined }),
  }
}
