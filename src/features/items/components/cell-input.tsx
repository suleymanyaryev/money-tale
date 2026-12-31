import { useId, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { FieldError } from '@/shared/ui/field-error'

interface CellInputProps extends ComponentProps<'input'> {
  /** Why its text was refused. */
  reason: string | undefined
}

/** The look of a cell of the products, with the reason under it. */
export function CellInput({ reason, className, ...props }: CellInputProps) {
  const id = useId()
  return (
    <>
      <input
        aria-invalid={reason ? true : undefined}
        aria-describedby={reason ? id : undefined}
        autoComplete="off"
        spellCheck={false}
        className={cn(
          'min-h-11 w-full min-w-0 rounded-sm border border-field bg-surface px-2 placeholder:text-muted aria-invalid:border-danger lg:min-h-8 lg:border-transparent lg:bg-transparent lg:hover:border-field lg:focus:border-field lg:focus:bg-surface',
          className,
        )}
        {...props}
      />
      {reason && (
        <FieldError id={id} className="px-2 pb-1">
          {reason}
        </FieldError>
      )}
    </>
  )
}
