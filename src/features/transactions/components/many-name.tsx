import { useState, type KeyboardEvent, type Ref } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import {
  allMatching,
  highlighted,
  suggestionKey,
  type Suggestion,
} from '@/shared/suggestions/suggestions'
import { TextField } from '@/shared/ui/text-field'

interface ManyNameProps {
  label: string
  /** What a name is of, as in "No category …". */
  noun: string
  names: { id: string; name: string }[]
  text: string
  /** The text says which name is meant. */
  isRead: boolean
  /** With the id of a name that was picked. */
  onText: (text: string, pickedId?: string) => void
  ref: Ref<HTMLInputElement>
}

/** One name of a list, as the new value of many. */
export function ManyName({ label, noun, names, text, isRead, onText, ref }: ManyNameProps) {
  const [open, setOpen] = useState(false)
  const [moved, setMoved] = useState<number>()
  const suggestions = open ? allMatching(names, text) : []
  const highlight = highlighted(suggestions, moved, text)
  const typed = text.trim()
  const isUnclear = typed !== '' && !isRead && suggestions.length === 0
  const reason =
    allMatching(names, text).length > 0
      ? `Pick the ${noun} from the list.`
      : `No ${noun} “${typed}”.`

  function type(next: string) {
    onText(next)
    setOpen(true)
    setMoved(undefined)
  }

  function pick({ id, name }: Suggestion) {
    onText(name, id)
    setOpen(false)
    setMoved(undefined)
  }

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    const best = highlight === undefined ? undefined : suggestions[highlight]
    if (suggested?.kind === 'move') {
      setMoved(suggested.to)
    } else if (suggested) {
      pick(suggested.suggestion)
    } else if (best && event.key === 'Enter') {
      pick(best)
    } else if (event.key === 'ArrowDown') {
      setOpen(true)
    } else if (open && event.key === 'Escape') {
      setOpen(false)
    } else {
      return
    }
    event.preventDefault()
  }

  return (
    <div className="relative">
      <TextField
        ref={ref}
        label={label}
        error={isUnclear ? reason : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(event) => type(event.target.value)}
        // A phone has no ↓.
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={pick}
          className="absolute inset-x-0 top-full mt-1"
          keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
        />
      )}
    </div>
  )
}
