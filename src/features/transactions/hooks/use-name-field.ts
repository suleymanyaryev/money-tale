import { useState, type KeyboardEvent } from 'react'
import {
  allMatching,
  highlighted,
  suggestionKey,
  type Suggestion,
} from '@/shared/suggestions/suggestions'

interface NameFieldOptions {
  names: Suggestion[]
  text: string
  onTake: (suggestion: Suggestion) => void
  /**
   * For a field that drops its typed text on closing. Passing it also makes Escape taken when text
   * is typed and nothing matches, as there is text to drop.
   */
  onClose?: () => void
}

/** The suggestions of a text field for names, and its keys. All names show with ↓, though nothing is typed. */
export function useNameField({ names, text, onTake, onClose }: NameFieldOptions) {
  const [isOpen, setIsOpen] = useState(false)
  const [moved, setMoved] = useState<number>()
  const suggestions = isOpen ? allMatching(names, text) : []
  const highlight = highlighted(suggestions, moved, text)

  function open() {
    setIsOpen(true)
  }

  function openAnew() {
    setIsOpen(true)
    setMoved(undefined)
  }

  function close() {
    setIsOpen(false)
    setMoved(undefined)
    onClose?.()
  }

  function take(suggestion: Suggestion) {
    close()
    onTake(suggestion)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) {
      return
    }
    const suggested = suggestionKey(event.key, suggestions, highlight)
    const best = highlight === undefined ? undefined : suggestions[highlight]
    if (suggested?.kind === 'move') {
      setMoved(suggested.to)
    } else if (suggested) {
      take(suggested.suggestion)
    } else if (best && event.key === 'Enter') {
      take(best)
    } else if (event.key === 'ArrowDown') {
      open()
    } else if (isOpen && event.key === 'Escape' && (suggestions.length > 0 || (text && onClose))) {
      // With no suggestions, only a field that drops its text on closing uses Esc. The others leave
      // it to what is around them.
      close()
    } else {
      return
    }
    event.preventDefault()
  }

  return { suggestions, highlight, open, openAnew, close, take, onKeyDown }
}
