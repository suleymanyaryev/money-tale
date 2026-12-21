import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { CellField } from '../logic/cell-value'
import type { KeyPress } from '../logic/key-press'
import { highlighted, suggestionKey, suggestionsFor } from '../logic/suggestions'
import { SuggestionList } from './suggestion-list'

interface CellEditorProps {
  field: CellField
  initial: string
  /** The active ones, which a new choice comes from. */
  lists: {
    items: { name: string }[]
    categories: { name: string }[]
    wallets: { name: string }[]
    people: { name: string }[]
    events: { name: string }[]
    shops: { name: string }[]
    tags: { name: string }[]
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

export function CellEditor({ field, initial, lists, onEnd }: CellEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initial)
  // Nothing is suggested until something is typed, so the suggestions do not hide the value. An
  // emptied cell suggests nothing either, so Enter can leave it empty.
  const [touched, setTouched] = useState(false)
  const [moved, setMoved] = useState<number>()
  const suggestions =
    touched &&
    text.trim() !== '' &&
    (field === 'item' || field === 'category' || field === 'wallet')
      ? suggestionsFor(field, text, {
          items: lists.items,
          categories: lists.categories,
          wallets: lists.wallets,
          people: lists.people,
          events: lists.events,
          shops: lists.shops,
          tags: lists.tags,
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
    // The grid and the app's single-key shortcuts must not see what is typed here. A key with
    // Alt, Cmd or Ctrl is no typing, and the grid ignores it, so the app's shortcuts get it.
    if (!event.altKey && !event.metaKey && !event.ctrlKey) {
      event.stopPropagation()
    }
    const chosen = highlight === undefined ? undefined : suggestions[highlight]
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      end(event, suggested.suggestion)
    } else if (chosen && event.key === 'Enter') {
      event.preventDefault()
      if (chosen.create || chosen.name.toLowerCase() === text.trim().toLowerCase()) {
        end(event, chosen)
      } else {
        // A name that only holds the typed text is completed, so a typo does not become another name.
        setText(chosen.name)
        setMoved(undefined)
      }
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
