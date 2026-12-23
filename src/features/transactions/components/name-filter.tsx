import { useState } from 'react'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { useNameField } from '../hooks/use-name-field'
import {
  addFilters,
  namesOf,
  removeFilter,
  valueName,
  type Filter,
  type FilterLists,
  type NamedField,
} from '../logic/filters'
import { ChipField } from './chip-field'

interface NameFilterProps {
  field: NamedField
  label: string
  filters: Filter[]
  lists: FilterLists
  edit: (filters: Filter[]) => void
}

export function NameFilter({ field, label, filters, lists, edit }: NameFilterProps) {
  const [text, setText] = useState('')
  const chosen = filters.filter((filter) => filter.field === field)
  const left = lists[field].filter(({ id }) => chosen.every(({ value }) => value !== id))
  const { suggestions, highlight, open, openAnew, close, take, onKeyDown } = useNameField({
    names: namesOf(left),
    text,
    onTake({ name }) {
      const named = left.filter((one) => one.name === name)
      edit(
        addFilters(
          filters,
          named.map(({ id }) => ({ field, value: id })),
        ),
      )
    },
    onClose: () => setText(''),
  })
  const isUnknown = text.trim() !== '' && suggestions.length === 0
  const other = chosen.length > 0 ? 'other ' : ''

  return (
    <ChipField
      label={label}
      placeholder={chosen.length > 0 ? 'or …' : 'any'}
      chips={chosen.map((filter) => ({
        filter,
        text: valueName(field, filter.value, lists)!,
      }))}
      onRemove={(filter) => edit(removeFilter(filters, filter))}
      reason={isUnknown ? `No ${other}${field} “${text.trim()}”.` : undefined}
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        openAnew()
      }}
      // A phone has no ↓.
      onClick={open}
      onKeyDown={(event) => {
        onKeyDown(event)
        if (isUnknown && event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault()
        }
      }}
      onBlur={close}
    >
      {suggestions.length > 0 && (
        <SuggestionPopover
          suggestions={suggestions}
          highlight={highlight}
          onPick={take}
          className="absolute inset-x-0 top-full mt-1"
          keys="↑ ↓ choose · Enter or Tab takes · Esc closes"
        />
      )}
    </ChipField>
  )
}
