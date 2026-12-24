import { useId, type Ref } from 'react'
import type { SelectControl, SelectGroup, SelectOption } from './options'

interface NativeSelectProps extends SelectControl {
  options: (SelectOption | SelectGroup)[]
  ref?: Ref<HTMLElement>
}

const nativeOption = ({ value, label }: SelectOption) => (
  <option key={value} value={value}>
    {label}
  </option>
)

/** The browser's own select, which phones keep. */
export function NativeSelect({
  label,
  options,
  placeholder,
  onChange,
  ref,
  ...props
}: NativeSelectProps) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        ref={ref as Ref<HTMLSelectElement>}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 min-w-0 rounded-ui border border-field bg-surface px-2 aria-invalid:border-danger"
        {...props}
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
    </div>
  )
}
