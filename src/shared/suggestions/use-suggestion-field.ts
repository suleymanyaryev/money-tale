import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { highlighted, suggestionKey, type Suggestion } from './suggestions'

interface SuggestionFieldOptions {
  suggestionsFor: (text: string) => Suggestion[]
  /** With nothing when Enter is pressed and no suggestion is highlighted. */
  onTake: (suggestion: Suggestion | undefined, text: string) => void
  onCancel: () => void
  /** The focus moved elsewhere. */
  onLeave: () => void
}

/** A text field that only takes one of its suggestions, and has the keyboard as soon as it shows. */
export function useSuggestionField({
  suggestionsFor,
  onTake,
  onCancel,
  onLeave,
}: SuggestionFieldOptions) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [moved, setMoved] = useState<number>()
  const [refusal, setRefusal] = useState<string>()
  const suggestions = suggestionsFor(text)
  const highlight = highlighted(suggestions, moved, text)
  useEffect(() => inputRef.current?.focus(), [])

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) {
      return
    }
    const suggested = suggestionKey(event.key, suggestions, highlight)
    if (suggested?.kind === 'move') {
      event.preventDefault()
      setMoved(suggested.to)
    } else if (suggested?.kind === 'take') {
      event.preventDefault()
      onTake(suggested.suggestion, text)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      onTake(highlight === undefined ? undefined : suggestions[highlight], text)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
    }
  }

  return {
    suggestions,
    highlight,
    refusal,
    setRefusal,
    inputProps: {
      ref: inputRef,
      'aria-invalid': refusal ? true : undefined,
      autoComplete: 'off',
      spellCheck: false,
      value: text,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value)
        setMoved(undefined)
        setRefusal(undefined)
      },
      onKeyDown,
      // A window losing the focus leaves the field the active element, and open.
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        if (document.activeElement !== event.currentTarget) {
          onLeave()
        }
      },
    },
  }
}
