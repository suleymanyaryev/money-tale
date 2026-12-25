import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface ButtonProps extends ComponentProps<'button'> {
  primary?: boolean
}

export function Button({ primary, className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'relative inline-flex min-h-11 items-center gap-2 rounded-ui border px-3 whitespace-nowrap disabled:opacity-50 lg:min-h-8',
        primary
          ? 'border-accent bg-accent font-semibold text-on-accent hover:bg-accent-hover'
          : 'border-field bg-surface hover:bg-tint',
        className,
      )}
      {...props}
    />
  )
}
