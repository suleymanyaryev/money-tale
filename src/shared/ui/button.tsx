import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

interface ButtonProps extends ComponentProps<'button'> {
  primary?: boolean
  /**
   * While work runs, such as Save while it saves and the buttons of the restore dialog while it
   * restores: dimmed, and a press does nothing. Not `disabled`, which takes the keyboard off the
   * button for good, in Chrome and in WebKit.
   */
  busy?: boolean
}

export function Button({ primary, busy, className, onClick, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) {
          // Also stops a submit, by Enter in a field as well.
          event.preventDefault()
        } else {
          onClick?.(event)
        }
      }}
      className={cn(
        'relative inline-flex min-h-11 items-center gap-2 rounded-ui border px-3 whitespace-nowrap disabled:opacity-50 aria-disabled:opacity-50 lg:min-h-8',
        primary
          ? 'border-accent bg-accent font-semibold text-on-accent hover:bg-accent-hover'
          : 'border-field bg-surface hover:bg-tint',
        className,
      )}
      {...props}
    />
  )
}
