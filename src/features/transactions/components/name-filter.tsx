import { useState, type KeyboardEvent } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { allMatching, highlighted, suggestionKey } from '@/shared/suggestions/suggestions'
import {
  addFilters,
  namesOf,
  removeFilter,
  type Filter,
  type FilterLists,
  type NamedField,
} from '../logic/filters'
import { ChipField } from './chip-field'

interface NameFilterProps {
  field: NamedField
  label: string
  filters: Filter[]
  list: FilterLists[NamedField]
  edit: (filters: Filter[]) => void
}

/** Any number of names from the list. */
export function NameFilter({ field, label, filters, list, edit }: NameFilterProps) {
  const [text, setText] = useState('')
  // All names show, though nothing is typed.
  const [open, setOpen] = useState(false)
  const [moved, setMoved] = useState<number>()
  const chosen = filters.filter((filter) => filter.field === field)
  const left = list.filter(({ id }) => chosen.every(({ value }) => value !== id))
  const suggestions = open || text ? allMatching(namesOf(left), text) : []
  const highlight = highlighted(suggestions, moved, text)
  const isUnknown = text.trim() !== '' && suggestions.length === 0
  const other = chosen.length > 0 ? 'other ' : ''

  function reset() {
    setText('')
    setOpen(false)
    setMoved(undefined)
  }

  function take(name: string) {
    const named = left.filter((one) => one.name === name)
    edit(
      addFilters(
        filters,
        named.map(({ id }) => ({ field, value: id })),
      ),
    )
    reset()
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
      take(suggested.suggestion.name)
    } else if (best && event.key === 'Enter') {
      take(best.name)
    } else if (event.key === 'ArrowDown') {
      setOpen(true)
    } else if ((text || suggestions.length > 0) && event.key === 'Escape') {
      reset()
    } else if (!isUnknown || event.key !== 'Enter') {
      return
    }
    event.preventDefault()
  }

  return (
    <ChipField
      label={label}
      placeholder={chosen.length > 0 ? 'or …' : 'any'}
      chips={chosen.map((filter) => ({
        filter,
        text: list.find(({ id }) => id === filter.value)!.name,
      }))}
      onRemove={(filter) => edit(removeFilter(filters, filter))}
      reason={isUnknown ? `No ${other}${field} “${text.trim()}”.` : undefined}
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        setMoved(undefined)
      }}
      // A phone has no ↓.
      onClick={() => setOpen(true)}
      onKeyDown={onKeyDown}
      onBlur={reset}
    >
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={({ name }) => take(name)}
          className="absolute inset-x-0 top-full mt-1"
          keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
        />
      )}
    </ChipField>
  )
}
