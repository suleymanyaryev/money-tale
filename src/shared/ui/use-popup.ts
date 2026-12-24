import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { useCommandStore } from '@/shared/commands/commands'

/**
 * The open state and the keys of a Base UI popup that belongs to one control of a pane. Give the
 * popup `finalFocus={false}`: Base UI gives the keyboard back a moment later, and would take it
 * from where Tab or the key after the prefix has put it.
 *
 * Esc needs nothing here: Base UI closes the popup and keeps the key from the pane.
 */
export function usePopup<Control extends HTMLElement>() {
  const controlRef = useRef<Control>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const focused = document.activeElement!
    // Nowhere, as the popup may have gone. happy-dom, which the tests run in, still names what had it.
    const isLost = focused === document.body || !focused.isConnected
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Base UI puts the focus on a clicked option after it has asked to close.
    if (!open && wasOpenRef.current && (isLost || popupRef.current?.contains(focused))) {
      controlRef.current!.focus()
    }
    wasOpenRef.current = open
  }, [open])

  // The prefix never reaches the popup, as the app takes it first.
  useEffect(
    () =>
      useCommandStore.subscribe(({ armed }) => {
        if (armed) {
          setOpen(false)
        }
      }),
    [],
  )

  return {
    controlRef,
    popupRef,
    open,
    setOpen,
    /** Closes at once, so that the pane, which sees the key next, moves on from the control. */
    closeOnTab: (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- The pane reads the page in this same key press.
        flushSync(() => setOpen(false))
      }
    },
  }
}
