import { useId } from 'react'
import { cn } from '@/shared/lib/cn'

interface PillChoiceProps<Value extends string> {
  /** What is chosen, for assistive technology. */
  label: string
  options: readonly { value: Value; title: string }[]
  value: Value
  onChange: (value: Value) => void
  /** Of each option, such as its height on a phone. */
  optionClassName?: string
}

/**
 * One of a few, side by side, which wrap when they do not fit. Radio buttons give one Tab stop, and
 * the arrows change the choice.
 */
export function PillChoice<Value extends string>({
  label,
  options,
  value,
  onChange,
  optionClassName,
}: PillChoiceProps<Value>) {
  const groupId = useId()
  return (
    <fieldset
      aria-label={label}
      className="flex min-w-0 flex-wrap rounded-3xl border border-edge bg-surface p-0.5 text-[13px]"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'max-w-full truncate rounded-full px-3 py-0.5 hover:bg-tint has-checked:bg-accent has-checked:font-semibold has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
            optionClassName,
          )}
        >
          <input
            type="radio"
            name={groupId}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.title}
        </label>
      ))}
    </fieldset>
  )
}
