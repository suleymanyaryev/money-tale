import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, suggestionKey, type Suggestion } from '@/shared/suggestions/suggestions'

interface ProductTargetProps {
  /** Such as "Move “Persil” to". */
  label: string
  noun: 'item' | 'product'
  suggestionsFor: (text: string) => Suggestion[]
  onPick: (name: string) => void
  /** Nothing is picked. */
  onCancel: () => void
  onLeave: () => void
}

/** The text field that asks where a product moves to or what it is merged into. */
export function ProductTarget({
  label,
  noun,
  suggestionsFor,
  onPick,
  onCancel,
  onLeave,
}: ProductTargetProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [moved, setMoved] = useState<number>()
  const [refusal, setRefusal] = useState<string>()
  const suggestions = suggestionsFor(text)
  const highlight = highlighted(suggestions, moved, text)
  useEffect(() => inputRef.current?.focus(), [])

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      onPick(suggested.suggestion.name)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (highlight === undefined) {
        setRefusal(text.trim() ? `No other ${noun} “${text.trim()}”.` : `Type the ${noun}.`)
      } else {
        onPick(suggestions[highlight]!.name)
      }
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
    }
  }

  return (
    <div className="relative grid gap-1 px-2 py-2">
      <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {label}
        <input
          ref={inputRef}
          aria-invalid={refusal ? true : undefined}
          placeholder={noun}
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setMoved(undefined)
            setRefusal(undefined)
          }}
          onKeyDown={onKeyDown}
          // A window losing the focus leaves the field the active element, and open.
          onBlur={(event) => {
            if (document.activeElement !== event.currentTarget) {
              onLeave()
            }
          }}
          className="min-h-11 min-w-40 flex-1 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-8"
        />
      </label>
      {refusal && (
        <p role="alert" className="text-sm text-danger">
          {refusal}
        </p>
      )}
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={({ name }) => onPick(name)}
          className="absolute inset-x-2 top-full"
          keys="↑ ↓ choose · Enter or Tab takes · Esc goes back"
        />
      )}
    </div>
  )
}
