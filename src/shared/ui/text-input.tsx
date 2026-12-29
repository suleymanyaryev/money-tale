import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

/** The input of `TextField`, for a place with no label above it and no error under it. */
export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'min-h-11 min-w-0 rounded-ui border border-field bg-surface px-3 aria-invalid:border-danger lg:min-h-9',
        className,
      )}
      {...props}
    />
  )
}
