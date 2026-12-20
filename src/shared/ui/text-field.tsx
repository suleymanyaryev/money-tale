import { useId, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  /** Why the value was refused. Shown under the field. */
  error?: string
}

export function TextField({ label, error, className, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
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
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
