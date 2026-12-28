import { useId, type Ref } from 'react'
import { cn } from '@/shared/lib/cn'
import type { SelectOption, SelectProps } from './options'
import { useRefusal } from './use-refusal'

const nativeOption = ({ value, label }: SelectOption) => (
  <option key={value} value={value}>
    {label}
  </option>
)

export function NativeSelect({
  id,
  label,
  hideLabel,
  options,
  placeholder,
  onChange,
  error,
  ref,
  ...props
}: SelectProps) {
  const ownId = useId()
  const controlId = id ?? ownId
  const { refused, reason } = useRefusal(error, props['aria-describedby'])
  return (
    <div className="grid gap-1">
      <label htmlFor={controlId} className={cn(hideLabel && 'sr-only')}>
        {label}
      </label>
      {/* eslint-disable-next-line no-restricted-syntax -- The one place that draws the select of a phone. */}
      <select
        id={controlId}
        ref={ref as Ref<HTMLSelectElement>}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 min-w-0 rounded-ui border border-field bg-surface px-2 aria-invalid:border-danger"
        {...props}
        {...refused}
      >
        {placeholder !== undefined && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) =>
          'options' in option ? (
            <optgroup key={option.label} label={option.label}>
              {option.options.map((one) => nativeOption(one))}
            </optgroup>
          ) : (
            nativeOption(option)
          ),
        )}
      </select>
      {reason}
    </div>
  )
}
