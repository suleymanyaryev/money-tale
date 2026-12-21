import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { forgetPane, noteFocus, showPane, usePaneStore } from './pane-moves'

interface PaneProps {
  /** Missing on a page of one pane, which shows no number and takes the keyboard as pane 1. */
  number?: number
  /** False while the pane cannot take the keyboard. Its number then shows dimmed. */
  usable?: boolean
  /** Puts the keyboard at the pane's starting place, for when there is no place to go back to. */
  start: (pane: HTMLElement) => void
  /** Makes the pane usable, so its number works while it cannot be used. */
  open?: () => void
  className?: string
  children: ReactNode
}

/** A numbered part of a page that takes the keyboard as one unit. */
export function Pane({ number, usable = true, start, open, className, children }: PaneProps) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const active = usePaneStore((state) => state.active === id)
  const armed = useCommandStore((state) => state.armed)
  useEffect(() => showPane(id, { number: number ?? 1, usable, start, open, element: ref.current! }))
  useEffect(() => () => forgetPane(id), [id])

  return (
    <div
      ref={ref}
      data-pane={number}
      onFocus={(event) => noteFocus(id, event.target)}
      onPointerDown={() => usePaneStore.setState({ active: id })}
      className={cn('relative', className)}
    >
      {children}
      {active && (
        <span className="pointer-events-none absolute inset-0 z-20 hidden shadow-[inset_0_3px_0_0_var(--color-action)] lg:block" />
      )}
      {armed && number !== undefined && (
        <span
          className={cn(
            'pointer-events-none absolute top-0 right-0 z-30 hidden h-3.5 min-w-6 rounded-bl-md border-b border-l px-1.5 text-center text-[11px] leading-3.5 font-semibold lg:block',
            usable
              ? 'border-accent bg-tint text-anchor'
              : 'border-dashed border-field bg-page text-muted opacity-60',
          )}
        >
          {number}
        </span>
      )}
    </div>
  )
}
