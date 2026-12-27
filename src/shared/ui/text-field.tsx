import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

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
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            'min-h-11 min-w-0 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-9',
            className,
          )}
          {...props}
        />
        {button}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
