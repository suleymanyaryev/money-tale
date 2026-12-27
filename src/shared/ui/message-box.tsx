import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

/** The box of a message at the foot of a page. */
export function MessageBox({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'mt-2 flex items-center gap-3 rounded-xl border border-field bg-surface p-3 shadow-lg',
        className,
      )}
      {...props}
    />
  )
}
