import { useState, type KeyboardEvent, type Ref } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { allMatching, highlighted, suggestionKey } from '@/shared/suggestions/suggestions'
import { TextField } from '@/shared/ui/text-field'
import { namesOf } from '../logic/filters'

interface ManyNameProps {
  label: string
  /** What a name is of, as in "No category …". */
  noun: string
  names: { name: string }[]
  text: string
  onText: (text: string) => void
  ref: Ref<HTMLInputElement>
}

/** One name of a list, as the new value of many. */
export function ManyName({ label, noun, names, text, onText, ref }: ManyNameProps) {
  const [open, setOpen] = useState(false)
  const [moved, setMoved] = useState<number>()
  const suggestions = open ? allMatching(namesOf(names), text) : []
  const highlight = highlighted(suggestions, moved, text)
  const typed = text.trim()
  const isNamed = names.some(({ name }) => name.toLowerCase() === typed.toLowerCase())
  const isUnknown = typed !== '' && !isNamed && suggestions.length === 0

  function write(next: string, isOpen: boolean) {
    onText(next)
    setOpen(isOpen)
    setMoved(undefined)
  }

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    const best = highlight === undefined ? undefined : suggestions[highlight]
    if (suggested?.kind === 'move') {
      setMoved(suggested.to)
    } else if (suggested) {
      write(suggested.suggestion.name, false)
    } else if (best && event.key === 'Enter') {
      write(best.name, false)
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
        error={isUnknown ? `No ${noun} “${typed}”.` : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(event) => write(event.target.value, true)}
        // A phone has no ↓.
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={({ name }) => write(name, false)}
          className="absolute inset-x-0 top-full mt-1"
          keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
        />
      )}
    </div>
  )
}
