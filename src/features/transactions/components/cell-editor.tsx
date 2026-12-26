import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, suggestionKey, type Suggestion } from '@/shared/suggestions/suggestions'
import { typedName, type CellEnd, type CellField } from '../logic/cell-value'
import type { Folded } from '../logic/folded'
import type { KeyPress } from '../logic/key-press'
import type { LastUsed } from '../logic/filled-by-name'
import type { Product } from '../logic/read-pieces'
import { itemAndProductSuggestions, suggestionsFor } from '../logic/suggestions'
import { CreateProduct } from './create-product'

interface CellEditorProps {
  field: CellField
  /** What the field is called, when that is not its own name. */
  name?: string
  initial: string
  /** The active ones, which a new choice comes from. */
  lists: {
    items: { id: string; name: string }[]
    categories: { id: string; name: string }[]
    wallets: { id: string; name: string }[]
    people: { id: string; name: string }[]
    events: { id: string; name: string }[]
    shops: { id: string; name: string }[]
    tags: { id: string; name: string }[]
    units: { id: string; name: string }[]
    products: Product[]
    lastUsed?: LastUsed
    onReceipt?: boolean
    folded?: Folded
    noShopOrEvent?: boolean
  }
  /** The amount offered while the field is empty. */
  proposal?: string
  /** Leaving the field in any way ends the edit, also a click elsewhere. */
  keepsWhenLeft?: boolean
  /**
   * Enter, Tab or Escape (or a click on a suggestion, as Enter) ended the edit. The owner decides
   * from the key what to do next. No key means the focus moved elsewhere, and the edit
   * is kept as Tab keeps it.
   */
  onEnd: (end: CellEnd, key: KeyPress | undefined) => void
}

const popoverPlace = 'fixed w-96 max-w-[90vw]'

const enterKey: KeyPress = {
  key: 'Enter',
  code: 'Enter',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
}

export function CellEditor({
  field,
  name = field,
  initial,
  lists,
  proposal,
  keepsWhenLeft = false,
  onEnd,
}: CellEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initial)
  // Nothing is suggested until something is typed, so the suggestions do not hide the value. An
  // emptied cell suggests nothing either, so Enter can leave it empty.
  const [touched, setTouched] = useState(false)
  const [moved, setMoved] = useState<number>()
  const [closed, setClosed] = useState(false)
  // Set once "Create product …" is taken, while its item field has the keyboard.
  const [newProduct, setNewProduct] = useState<string>()
  const typed = touched && text.trim() !== '' ? typedName(field, text, lists) : undefined
  const proposes = proposal !== undefined && text.trim() === ''
  function offered(): Suggestion[] {
    if (!typed) {
      return proposes ? [{ name: proposal }] : []
    }
    return typed.list === 'item'
      ? itemAndProductSuggestions(typed.text, {
          ...lists,
          lastUnits: lists.lastUsed?.lastUnits ?? {},
        })
      : suggestionsFor(typed.list, typed.text, lists)
  }
  const suggestions = closed ? [] : offered()
  // Leaving the field takes the highlighted one, and an amount is taken only on purpose.
  const highlight =
    proposes && moved === undefined ? undefined : highlighted(suggestions, moved, typed?.text)
  const completed = (name: string) => typed?.completed(name) ?? name
  useEffect(() => inputRef.current?.focus(), [])

  // An owner that moves the focus as the edit ends also makes the field lose it, which is no second end.
  const endedRef = useRef(false)

  function end(
    key: KeyPress | undefined,
    chosen = highlight === undefined ? undefined : suggestions[highlight],
  ) {
    if (endedRef.current) {
      return
    }
    endedRef.current = true
    // A product that was asked for and not finished must not be kept as a new item.
    const taken = newProduct === undefined ? chosen?.create : 'product'
    const create = taken === 'unit' || taken === 'product' ? taken : undefined
    // Leaving the field takes the highlighted one, but not one of several of a name: a guess.
    const kept = key === undefined && chosen?.written !== undefined ? undefined : chosen
    onEnd({ text: kept ? completed(kept.written ?? kept.name) : text, create }, key)
  }

  function take(key: KeyPress, suggestion: Suggestion) {
    if (suggestion.create === 'product') {
      setNewProduct(suggestion.name)
    } else {
      end(key, suggestion)
    }
  }

  function takeOrComplete(key: KeyPress, chosen: Suggestion) {
    const isTyped = chosen.name.toLowerCase() === typed?.text.trim().toLowerCase()
    if (chosen.create || (isTyped && chosen.written === undefined)) {
      take(key, chosen)
    } else {
      // A name that only holds the typed text is completed, so a typo does not become another
      // name. So is one of several of a name, so that the one Enter keeps is seen first.
      setText(completed(chosen.written ?? chosen.name))
      setMoved(undefined)
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // The grid must not see what is typed here. A key with Alt, Cmd or Ctrl is no typing, and the
    // grid ignores it, so the app's shortcuts get it.
    if (!event.altKey && !event.metaKey && !event.ctrlKey) {
      event.stopPropagation()
    }
    const chosen = highlight === undefined ? undefined : suggestions[highlight]
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take' && !(proposes && event.shiftKey)) {
      event.preventDefault()
      take(event, suggested.suggestion)
    } else if (chosen && event.key === 'Enter') {
      event.preventDefault()
      takeOrComplete(event, chosen)
    } else if (event.key === 'Escape' && suggestions.length > 0) {
      event.preventDefault()
      setClosed(true)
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
    popup.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - popup.offsetWidth - 8))}px`
    popup.style.top = `${box.bottom + 4}px`
    popup.style.maxHeight = `min(20rem, ${window.innerHeight - box.bottom - 12}px)`
  }

  return (
    <>
      <input
        ref={inputRef}
        aria-label={`Edit ${name}`}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setTouched(true)
          setMoved(undefined)
          setClosed(false)
          setNewProduct(undefined)
        }}
        onKeyDown={onKeyDown}
        // In a cell only the prefix moving the focus ends the edit; a click elsewhere does not. A
        // window losing the focus never does, and leaves the field the active element.
        onBlur={(event) => {
          const byPrefix = event.relatedTarget && useCommandStore.getState().armed
          const left = keepsWhenLeft && document.activeElement !== event.currentTarget
          if (byPrefix || left) {
            end(undefined)
          }
        }}
        onFocus={(event) => !touched && initial.length > 1 && event.currentTarget.select()}
        className="w-full min-w-0 rounded-sm border border-accent bg-surface px-1.5 text-ink outline-none"
      />
      {newProduct !== undefined && (
        <CreateProduct
          ref={placeUnder}
          name={newProduct}
          lists={lists}
          onCreated={(product) => {
            endedRef.current = true
            onEnd({ text: product.name, product }, enterKey)
          }}
          onCancel={(focusMoved) => {
            setNewProduct(undefined)
            if (!focusMoved) {
              inputRef.current?.focus()
            } else if (useCommandStore.getState().armed) {
              end(undefined)
            }
          }}
          className={popoverPlace}
        />
      )}
      {newProduct === undefined && suggestions.length > 0 && (
        <SuggestionPopover
          ref={placeUnder}
          suggestions={suggestions}
          highlight={highlight}
          onPick={(suggestion) => take(enterKey, suggestion)}
          className={popoverPlace}
        />
      )}
    </>
  )
}
