import type { ChangeEvent, FocusEvent } from 'react'

interface DraftField {
  /** What is typed in the field while it has the keyboard. */
  draft: string | undefined
  setDraft: (draft: string | undefined) => void
  saved: string
  onType: (text: string) => void
  /** The draft stays also when the keyboard leaves. */
  isRefused?: boolean
}

/** The field that has the keyboard shows what is typed there, not what another tab saves. */
export function draftField({ draft, setDraft, saved, onType, isRefused = false }: DraftField) {
  const value = draft ?? saved
  return {
    value,
    onFocus: () => setDraft(value),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const text = event.target.value
      setDraft(text)
      onType(text)
    },
    onBlur: (event: FocusEvent) => {
      // The field keeps the keyboard when the whole tab loses it.
      if (!isRefused && document.activeElement !== event.currentTarget) {
        setDraft(undefined)
      }
    },
  }
}
