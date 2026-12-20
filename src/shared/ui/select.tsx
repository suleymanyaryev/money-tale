import { useId, type ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface SelectProps extends ComponentProps<'select'> {
  label: string
}

export function Select({ label, className, ...props }: SelectProps) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className={cn(
          'min-h-11 min-w-0 rounded-ui border border-field bg-surface px-2 lg:min-h-9',
          className,
        )}
        {...props}
      />
    </div>
  )
}
