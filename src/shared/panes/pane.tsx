import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { forgetPane, noteFocus, registerPane, usePaneStore } from './pane-moves'

interface PaneProps {
  /** Missing on a page of one pane, which shows no number and takes the keyboard as pane 1. */
  number?: number
  /** Missing on a page whose commands name no pane. */
  name?: string
  /** False while the pane cannot take the keyboard. Its number then shows dimmed. */
  usable?: boolean
  /** Puts the keyboard at the pane's starting place, for when there is no place to go back to. */
  start: (pane: HTMLElement) => void
  /** Makes the pane usable, so its number works while it cannot be used. */
  open?: () => void
  className?: string
  children: ReactNode
}

function keepTabInside(event: KeyboardEvent<HTMLElement>) {
  // A control that uses Tab itself, such as the quick line taking a suggestion, has prevented it.
  if (
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  ) {
    return
  }
  event.preventDefault()
  // A list or a grid gives only its current row or cell a tab index, so it is one stop. A group
  // of radio buttons is one stop too, its checked one, as the browser would make it.
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, input[type="radio"]:not(:checked)') &&
      element.checkVisibility(),
  )
  // Not the target: a popup has given the keyboard back to its control, and is no part of the pane.
  const from = document.activeElement!
  // happy-dom, which the tests run in, says a node comes before itself.
  const lies = (stop: HTMLElement, side: number) =>
    stop !== from && from.compareDocumentPosition(stop) & side
  const next = event.shiftKey
    ? (stops.findLast((stop) => lies(stop, Node.DOCUMENT_POSITION_PRECEDING)) ?? stops.at(-1))
    : (stops.find((stop) => lies(stop, Node.DOCUMENT_POSITION_FOLLOWING)) ?? stops[0])
  next?.focus()
}

export function Pane({ number, name, usable = true, start, open, className, children }: PaneProps) {
  const id = useId()
  const moveNumber = number ?? 1
  const ref = useRef<HTMLDivElement>(null)
  const marked = usePaneStore((state) => state.active === id && state.usableCount > 1)
  const armed = useCommandStore((state) => state.armed)
  useEffect(() =>
    registerPane(id, { number: moveNumber, name, usable, start, open, element: ref.current! }),
  )
  useEffect(() => () => forgetPane(id), [id])

  return (
    <div
      ref={ref}
      data-pane={number}
      onFocus={(event) => noteFocus(id, { number: moveNumber, name }, event.target)}
      onKeyDown={keepTabInside}
      onPointerDown={() =>
        usePaneStore.setState({ active: id, activeNumber: moveNumber, activeName: name })
      }
      className={cn('relative', className)}
    >
      {children}
      {marked && (
        <span
          data-testid="focus-border"
          className="pointer-events-none absolute inset-[3px] z-20 hidden rounded-ui border border-accent lg:block"
        />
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
