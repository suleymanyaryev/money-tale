import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface ListRowProps {
  id?: string
  chosen: boolean
  /** Whether it is the list's one Tab stop. */
  tabbable: boolean
  /** Of a row with others under it: whether they are shown. */
  expanded?: boolean
  onChoose: () => void
  onKeyDown?: (event: KeyboardEvent) => void
  /** Its height, padding and gap. */
  className?: string
  children: ReactNode
}

/** The button of a row in the list of pane 1. */
export function ListRow({
  chosen,
  tabbable,
  expanded,
  onChoose,
  className,
  ...props
}: ListRowProps) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      aria-expanded={expanded}
      tabIndex={tabbable ? 0 : -1}
      onClick={(event) => {
        // Safari does not focus a button when it is clicked, and the arrows need the focus.
        event.currentTarget.focus()
        onChoose()
      }}
      className={cn(
        'flex w-full items-center rounded-[inherit] text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
        className,
      )}
      {...props}
    />
  )
}
