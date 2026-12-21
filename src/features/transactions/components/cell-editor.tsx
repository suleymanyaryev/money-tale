import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { GridField } from '../logic/cell-value'
import { highlighted, moveHighlight, suggestionsFor } from '../logic/suggestions'
import { SuggestionList } from './suggestion-list'

type KeyPress = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

interface CellEditorProps {
  field: GridField
  initial: string
  /** The active ones, which a new choice comes from. */
  lists: {
    items: { name: string }[]
    categories: { name: string }[]
    wallets: { name: string }[]
  }
  /**
   * Enter, Tab or Escape (or a click on a suggestion, as Enter) ended the edit. The owner decides
   * from the key what to do next. `create` says the text is a new item that must be made first.
   */
  onEnd: (end: { text: string; create: boolean }, key: KeyPress) => void
}

const enterKey: KeyPress = {
  key: 'Enter',
  code: 'Enter',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
}

/** One field of a saved or unsaved transaction, typed in place with the quick line's suggestions. */
export function CellEditor({ field, initial, lists, onEnd }: CellEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initial)
  // Nothing is suggested until something is typed, so the suggestions do not hide the value.
  const [touched, setTouched] = useState(false)
  const [moved, setMoved] = useState<number>()
  const suggestions =
    touched && (field === 'item' || field === 'category' || field === 'wallet')
      ? suggestionsFor(field, text, {
          items: lists.items,
          categories: lists.categories,
          wallets: lists.wallets,
        })
      : []
  const highlight = highlighted(suggestions, moved)
  useEffect(() => inputRef.current?.focus(), [])

  function end(
    key: KeyPress,
    chosen = highlight === undefined ? undefined : suggestions[highlight],
  ) {
    onEnd({ text: chosen?.name ?? text, create: chosen?.create ?? false }, key)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // The grid and the app's shortcuts must not see what is typed here.
    event.stopPropagation()
    if (suggestions.length > 0 && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      setMoved(moveHighlight(suggestions.length, highlight, event.key))
    } else if (event.key === 'Tab' && suggestions.length > 0) {
      event.preventDefault()
      // Tab takes "Create …" on purpose, which Enter does only after the arrows chose it.
      end(event, suggestions[highlight ?? suggestions.length - 1])
    } else if (['Enter', 'Tab', 'Escape'].includes(event.key)) {
      event.preventDefault()
      end(event)
    }
  }

  // The suggestions are fixed under the cell, because the grid scrolls and would cut them off.
  function placeUnder(popup: HTMLElement | null) {
    const box = inputRef.current?.getBoundingClientRect()
    if (!popup || !box) {
      return
    }
    popup.style.left = `${box.left}px`
    popup.style.top = `${box.bottom + 4}px`
  }

  return (
    <>
      <input
        ref={inputRef}
        aria-label={`Edit ${field}`}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setTouched(true)
          setMoved(undefined)
        }}
        onKeyDown={onKeyDown}
        onFocus={(event) => initial.length > 1 && event.currentTarget.select()}
        className="w-full min-w-0 rounded-sm border border-accent bg-surface px-1.5 text-ink outline-none"
      />
      {suggestions.length > 0 && (
        <div
          ref={placeUnder}
          className="fixed z-50 w-96 rounded-ui border border-edge bg-surface p-2 font-normal text-ink shadow-lg"
        >
          <SuggestionList
            suggestions={suggestions}
            highlight={highlight}
            onPick={(suggestion) => end(enterKey, suggestion)}
          />
        </div>
      )}
    </>
  )
}
