import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, suggestionKey, type Suggestion } from '@/shared/suggestions/suggestions'
import { suggestionsFor } from '../logic/suggestions'
import { createListName, createProduct } from '../utils/create-list-name'

interface CreateProductProps {
  name: string
  lists: Omit<Parameters<typeof suggestionsFor>[2], 'items'> & {
    items: { id: string; name: string }[]
  }
  onCreated: () => void
  /** Nothing is created. The focus goes back to the text, unless it went elsewhere already. */
  onCancel: (focusMoved: boolean) => void
  className: string
}

/** The row "Create product … of [item]" once it is taken, with the keyboard in its item field. */
export function CreateProduct({ name, lists, onCreated, onCancel, className }: CreateProductProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [moved, setMoved] = useState<number>()
  const [refusal, setRefusal] = useState<string>()
  const creatingRef = useRef(false)
  const suggestions = suggestionsFor('item', text, lists)
  const highlight = highlighted(suggestions, moved, text)
  useEffect(() => inputRef.current?.focus(), [])

  async function create(suggestion: Suggestion | undefined) {
    if (!suggestion) {
      setRefusal(
        text.trim()
          ? `No item “${text.trim()}”. Pick one, or choose Create item …`
          : 'Type the item it belongs to.',
      )
      return
    }
    if (creatingRef.current) {
      return
    }
    creatingRef.current = true
    const item = suggestion.create
      ? await createListName('item', suggestion.name)
      : lists.items.find((known) => known.name === suggestion.name)!
    const created = 'refusal' in item ? item : await createProduct(name, item.id)
    creatingRef.current = false
    if ('refusal' in created) {
      setRefusal(created.refusal)
    } else {
      onCreated()
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      void create(suggested.suggestion)
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      void create(highlight === undefined ? undefined : suggestions[highlight])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onCancel(false)
    }
  }

  return (
    <SuggestionPopover
      suggestions={suggestions}
      highlight={highlight}
      onPick={(suggestion) => void create(suggestion)}
      className={className}
      keys="↑ ↓ choose the item · Enter creates the product · Tab creates the item too · Esc goes back"
    >
      <div className="grid gap-1 border-t border-edge px-3 py-2 first:border-t-0">
        <label className="flex items-baseline gap-2">
          <span className="truncate">Create product “{name}” of</span>
          <input
            ref={inputRef}
            aria-label={`Item of “${name}”`}
            aria-invalid={refusal ? true : undefined}
            placeholder="item"
            autoComplete="off"
            spellCheck={false}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setMoved(undefined)
              setRefusal(undefined)
            }}
            // The popover keeps the focus where it is, and here a click must place the cursor.
            onMouseDown={(event) => event.stopPropagation()}
            onKeyDown={onKeyDown}
            // A window losing the focus leaves the field the active element, and the step open.
            onBlur={(event) => {
              if (document.activeElement !== event.currentTarget) {
                onCancel(true)
              }
            }}
            className="w-48 min-w-0 flex-1 rounded-ui border border-field bg-surface px-2 py-0.5 font-semibold"
          />
        </label>
        {refusal && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {refusal}
          </p>
        )}
      </div>
    </SuggestionPopover>
  )
}
