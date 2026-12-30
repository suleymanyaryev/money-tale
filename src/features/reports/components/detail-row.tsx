import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

export interface DetailRowProps {
  id: string
  /** Whether it is the one Tab stop of the lists. */
  tabbable: boolean
  onFocus: () => void
  onKeyDown: (event: KeyboardEvent) => void
  /** Missing on a row that only shows something. */
  onOpen?: () => void
  className?: string
  children: ReactNode
}

/** A row of a list in the pane of a category. */
export function DetailRow({ tabbable, onOpen, className, ...props }: DetailRowProps) {
  return (
    <button
      type="button"
      // Not `disabled`, as the arrow keys stop on it.
      aria-disabled={!onOpen}
      tabIndex={tabbable ? 0 : -1}
      onClick={(event) => {
        // Safari does not focus a button when it is clicked.
        event.currentTarget.focus()
        onOpen?.()
      }}
      className={cn(
        'grid w-full items-baseline gap-x-3 rounded-ui px-1.5 text-left text-sm -outline-offset-2',
        onOpen ? 'hover:bg-tint' : 'cursor-default!',
        className,
      )}
      {...props}
    />
  )
}
