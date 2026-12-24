import { Popover } from '@base-ui/react/popover'
import { CalendarDays } from 'lucide-react'
import { useImperativeHandle, type ComponentProps, type MouseEvent } from 'react'
import { calendarDate, readCalendarDate } from '@/shared/date/calendar-date'
import { Calendar } from './calendar'
import { TextField } from './text-field'
import { useDesktop } from './use-desktop'
import { usePopup } from './use-popup'

interface DateFieldProps extends Omit<
  ComponentProps<typeof TextField>,
  'type' | 'value' | 'onChange' | 'button' | 'className'
> {
  /** As `2026-12-20`, or what is typed so far. Check it with `whyNotDate`. */
  value: string
  onChange: (value: string) => void
  /**
   * The calendar does not offer the days before it. The browser's own field does not get it, as the
   * browser would then refuse the form with a message of its own.
   */
  earliest?: string
}

export function DateField({ earliest, ...props }: DateFieldProps) {
  return useDesktop() ? (
    <DesktopDateField earliest={earliest} {...props} />
  ) : (
    <TextField type="date" {...props} onChange={(event) => props.onChange(event.target.value)} />
  )
}

/** So that a click on an arrow of the calendar leaves the keyboard on the day it is on. */
const keepFocus = (event: MouseEvent) => event.preventDefault()

function DesktopDateField({ value, onChange, earliest, ref, disabled, ...props }: DateFieldProps) {
  const { controlRef, popupRef, open, setOpen, closeOnTab } = usePopup<HTMLInputElement>()
  useImperativeHandle(ref, () => controlRef.current!)

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next, { reason }) => {
        if (reason === 'focus-out') {
          // The browser is still moving the focus. Closed now, the field would take it instead.
          setTimeout(() => setOpen(false))
        } else {
          setOpen(next)
        }
      }}
    >
      <TextField
        ref={controlRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown') {
            return
          }
          event.preventDefault()
          setOpen(true)
        }}
        autoComplete="off"
        disabled={disabled}
        className="pr-9 tabular-nums"
        button={
          <Popover.Trigger
            aria-label="Open calendar"
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={keepFocus}
            className="absolute inset-y-0 right-0 grid w-9 place-items-center text-muted disabled:opacity-60"
          >
            <CalendarDays size={14} aria-hidden />
          </Popover.Trigger>
        }
        {...props}
      />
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
            <Calendar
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
