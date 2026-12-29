import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { FieldError } from './field-error'
import { TextInput } from './text-input'

interface TextFieldProps extends ComponentProps<'input'> {
  label: ReactNode
  /** For a field in a row that has no room for it. A screen reader still says it. */
  hideLabel?: boolean
  /** Why the value was refused. Shown under the field. */
  error?: string
  /** Drawn over the right end of the field. Leave room for it with `className`. */
  button?: ReactNode
}

export function TextField({
  id: givenId,
  label,
  hideLabel,
  error,
  button,
  className,
  ...props
}: TextFieldProps) {
  const ownId = useId()
  const id = givenId ?? ownId
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className={cn(hideLabel && 'sr-only')}>
        {label}
      </label>
      <div className="relative grid">
        <TextInput
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={className}
          {...props}
        />
        {button}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}
