import { useState } from 'react'
import { addFilters, removeFilter, type Filter } from '../logic/filters'
import { ChipField } from './chip-field'

interface TextFilterProps {
  filters: Filter[]
  edit: (filters: Filter[]) => void
}

const nothing = { text: '', added: undefined }

/** Text applies while it is typed, so the filter it has made changes with it. */
export function TextFilter({ filters, edit }: TextFilterProps) {
  const [typed, setTyped] = useState<{ text: string; added: Filter | undefined }>(nothing)
  const others = typed.added ? removeFilter(filters, typed.added) : filters
  const chips = others.filter(({ field }) => field === 'text')

  function type(text: string) {
    const value = text.trim()
    const isNew = value !== '' && chips.every((chip) => chip.value !== value)
    const added: Filter | undefined = isNew ? { field: 'text', value } : undefined
    setTyped({ text, added })
    edit(added ? addFilters(others, [added]) : others)
  }

  return (
    <ChipField
      label="Text"
      placeholder={chips.length > 0 ? 'or …' : 'in notes, items and products'}
      chips={chips.map((filter) => ({ filter, text: `“${filter.value}”` }))}
      onRemove={(filter) => edit(removeFilter(filters, filter))}
      value={typed.text}
      onChange={(event) => type(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || !typed.text.trim()) {
          return
        }
        event.preventDefault()
        setTyped(nothing)
      }}
      onBlur={() => setTyped(nothing)}
    />
  )
}
