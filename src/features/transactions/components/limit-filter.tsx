import { useId, useState } from 'react'
import { addFilters, type Filter, type LimitField } from '../logic/filters'
import { readLimit } from '../logic/limits'
import { FormRow } from './form-row'

interface LimitFilterProps {
  title: string
  /** One, or the smallest and the largest. */
  fields: { field: LimitField; label: string; placeholder: string }[]
  filters: Filter[]
  edit: (filters: Filter[]) => void
}

export function LimitFilter({ title, fields, filters, edit }: LimitFilterProps) {
  const reasonId = useId()
  // The text as typed, with the value it was read as. It gives way when the filter is changed elsewhere.
  const [typed, setTyped] = useState<
    Partial<Record<LimitField, { text: string; value: string | undefined }>>
  >({})
  // A value is not refused while it is still being typed.
  const [refused, setRefused] = useState<LimitField>()

  const inputs = fields.map(({ field, ...input }) => {
    const value = filters.find((filter) => filter.field === field)?.value
    const last = typed[field]
    const text = last && last.value === value ? last.text : (value ?? '')
    const read = text.trim() ? readLimit(field, text.trim(), '') : undefined
    return { ...input, field, text, reason: read && 'reason' in read ? read.reason : undefined }
  })
  const reason = inputs.find(({ field }) => field === refused)?.reason

  function type(field: LimitField, text: string) {
    const read = text.trim() ? readLimit(field, text.trim(), '') : undefined
    const value = read && 'value' in read ? read.value : undefined
    setTyped({ ...typed, [field]: { text, value } })
    setRefused(undefined)
    edit(
      value === undefined
        ? filters.filter((filter) => filter.field !== field)
        : addFilters(filters, [{ field, value }]),
    )
  }

  return (
    <FormRow title={title} reason={reason} reasonId={reasonId}>
      <div className="flex items-center gap-2">
        {inputs.map(({ field, label, placeholder, text, reason: unread }, at) => (
          <div key={field} className="contents">
            {at > 0 && <span className="text-muted">to</span>}
            <input
              type="text"
              aria-label={label}
              aria-invalid={(unread && field === refused) || undefined}
              aria-describedby={unread && field === refused ? reasonId : undefined}
              inputMode={field === 'min' || field === 'max' ? 'decimal' : undefined}
              autoComplete="off"
              placeholder={placeholder}
              value={text}
              onChange={(event) => type(field, event.target.value)}
              onKeyDown={(event) => {
                if (!unread || event.key !== 'Enter') {
                  return
                }
                event.preventDefault()
                setRefused(field)
              }}
              onBlur={() => unread && setRefused(field)}
              className="min-h-11 w-full min-w-0 flex-1 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-9"
            />
          </div>
        ))}
      </div>
    </FormRow>
  )
}
