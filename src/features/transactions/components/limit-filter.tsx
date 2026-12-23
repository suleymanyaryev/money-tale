import { useId, useState } from 'react'
import { addFilters, type Filter, type LimitField } from '../logic/filters'
import { orderProblem, readLimit } from '../logic/limits'
import { FormRow } from './form-row'
import { LimitInput } from './limit-input'

interface LimitFilterProps {
  title: string
  /** One, or the smallest and the largest. */
  fields: { field: LimitField; label: string; placeholder: string }[]
  filters: Filter[]
  edit: (filters: Filter[]) => void
}

const readText = (field: LimitField, text: string) =>
  text.trim() ? readLimit(field, text.trim(), '') : undefined

function valuesOf(texts: { field: LimitField; text: string }[]) {
  const values: Partial<Record<LimitField, string>> = {}
  for (const { field, text } of texts) {
    const read = readText(field, text)
    values[field] = read && 'value' in read ? read.value : undefined
  }
  return values
}

export function LimitFilter({ title, fields, filters, edit }: LimitFilterProps) {
  const reasonId = useId()
  // The text as typed, with the value it was read as. It gives way when the filter is changed elsewhere.
  const [typed, setTyped] = useState<
    Partial<Record<LimitField, { text: string; value: string | undefined }>>
  >({})
  // A value is not refused while it is still being typed.
  const [refused, setRefused] = useState<LimitField>()

  const texts = fields.map(({ field }) => {
    const value = filters.find((filter) => filter.field === field)?.value
    const last = typed[field]
    return { field, value, text: last && last.value === value ? last.text : (value ?? '') }
  })
  const disorder = orderProblem(valuesOf(texts))
  const inputs = texts.map(({ field, value, text }, at) => {
    const read = readText(field, text)
    const input = { ...fields[at]!, text }
    if (read && 'reason' in read) {
      return { ...input, reason: read.reason }
    }
    if (value !== undefined || !read) {
      return { ...input, reason: undefined }
    }
    // It was held back for the other limit, which may have been changed elsewhere since.
    return { ...input, text: disorder ? text : '', reason: disorder }
  })
  const reason = inputs.find(({ field }) => field === refused)?.reason

  function type(field: LimitField, text: string) {
    const next = inputs.map((input) => (input.field === field ? { field, text } : input))
    const values = valuesOf(next)
    if (orderProblem(values)) {
      // Like a value that cannot be read, it is no filter. The other one stays.
      values[field] = undefined
    }
    setTyped(
      Object.fromEntries(
        next.map((one) => [one.field, { text: one.text, value: values[one.field] }]),
      ),
    )
    setRefused(undefined)
    edit(
      addFilters(
        filters.filter((filter) =>
          next.every((one) => one.field !== filter.field || values[one.field]),
        ),
        next.flatMap((one) => {
          const value = values[one.field]
          return value ? { field: one.field, value } : []
        }),
      ),
    )
  }

  return (
    <FormRow title={title} reason={reason} reasonId={reasonId}>
      <div className="flex items-center gap-2">
        {inputs.map(({ field, label, placeholder, text, reason: unread }, at) => (
          <div key={field} className="contents">
            {at > 0 && <span className="text-muted">to</span>}
            <LimitInput
              isDecimal={field === 'min' || field === 'max'}
              reasonId={unread && field === refused ? reasonId : undefined}
              label={label}
              placeholder={placeholder}
              text={text}
              isUnread={unread !== undefined}
              onType={(next) => type(field, next)}
              onRefuse={() => setRefused(field)}
            />
          </div>
        ))}
      </div>
    </FormRow>
  )
}
