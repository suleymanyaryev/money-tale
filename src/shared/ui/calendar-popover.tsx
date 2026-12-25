import { Popover } from '@base-ui/react/popover'
import type { MouseEvent, ReactNode, RefObject } from 'react'
import { calendarDate, readCalendarDate } from '@/shared/date/calendar-date'
import { Calendar } from './calendar'
import type { usePopup } from './use-popup'

/** With what `usePopup` gives. */
interface CalendarPopoverProps extends Omit<ReturnType<typeof usePopup>, 'controlRef'> {
  controlRef: RefObject<HTMLElement | null>
  value: string
  onChange: (value: string) => void
  earliest?: string
  /** The control it opens under, with a `Popover.Trigger`. */
  children: ReactNode
}

/** So that a click on the trigger or an arrow of the calendar leaves the keyboard on the day it is on. */
export const keepFocus = (event: MouseEvent) => event.preventDefault()

export function CalendarPopover({
  controlRef,
  popupRef,
  open,
  setOpen,
  closeOnTab,
  value,
  onChange,
  earliest,
  children,
}: CalendarPopoverProps) {
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next, { reason }) => {
        if (reason === 'focus-out') {
          // The browser is still moving the focus. Closed now, the control would take it instead.
          setTimeout(() => setOpen(false))
        } else {
          setOpen(next)
        }
      }}
    >
      {children}
      <Popover.Portal>
        <Popover.Positioner anchor={controlRef} align="start" sideOffset={4} className="z-50">
          <Popover.Popup
            ref={popupRef}
            aria-label="Calendar"
            initialFocus={() =>
              popupRef.current!.querySelector<HTMLElement>(':scope td [tabindex="0"]')
            }
            finalFocus={false}
            onMouseDown={keepFocus}
            onKeyDown={closeOnTab}
            className="rounded-xl border border-edge bg-surface p-2.5 text-sm text-ink shadow-lg outline-none"
          >
            {/* Drawn anew, on its month and with the keyboard, when a key steps the date while it is open. */}
            <Calendar
              key={value}
              selected={readCalendarDate(value)}
              earliest={earliest ? readCalendarDate(earliest) : undefined}
              onSelect={(day) => {
                onChange(calendarDate(day))
                setOpen(false)
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
