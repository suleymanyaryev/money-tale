import { useId, type ComponentProps, type ReactNode } from 'react'
import type { Filter } from '../logic/filters'
import { focusLastChip } from '../utils/chip-keys'
import { FilterChip } from './filter-chip'
import { FormRow } from './form-row'

interface ChipFieldProps extends ComponentProps<'input'> {
  label: string
  chips: { filter: Filter; text: string }[]
  onRemove: (filter: Filter) => void
  /** Why what is typed names nothing. */
  reason?: string
  /** The suggestions. */
  children?: ReactNode
}

/** The values of one field as chips, with a text field for the next one. */
export function ChipField({
  label,
  chips,
  onRemove,
  reason,
  children,
  onKeyDown,
  ...input
}: ChipFieldProps) {
  const reasonId = useId()
  return (
    <FormRow title={label} reason={reason} reasonId={reasonId}>
      <div
        data-chips
        className="relative flex min-h-11 flex-wrap items-center gap-1 rounded-ui border border-field bg-surface px-1.5 py-1 focus-within:outline-2 focus-within:outline-accent has-aria-invalid:border-danger lg:min-h-9 lg:py-0.5"
      >
        {chips.map(({ filter, text }) => (
          <FilterChip key={filter.value} text={text} onRemove={() => onRemove(filter)} />
        ))}
        <input
          type="text"
          aria-label={label}
          aria-invalid={reason ? true : undefined}
          aria-describedby={reason ? reasonId : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onKeyDown={(event) => {
            const isEmpty = event.currentTarget.value === ''
            if (isEmpty && chips.length > 0 && /^(Backspace|ArrowLeft)$/.test(event.key)) {
              event.preventDefault()
              focusLastChip(event.currentTarget)
            } else {
              onKeyDown?.(event)
            }
          }}
          className="min-h-8 min-w-24 flex-1 bg-transparent px-1.5 outline-none lg:min-h-7"
          {...input}
        />
        {children}
      </div>
    </FormRow>
  )
}
