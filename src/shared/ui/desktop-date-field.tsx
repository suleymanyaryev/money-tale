import { Popover } from '@base-ui/react/popover'
import { CalendarDays } from 'lucide-react'
import { useImperativeHandle, type ComponentProps } from 'react'
import { CalendarPopover, keepFocus } from './calendar-popover'
import { TextField } from './text-field'
import { usePopup } from './use-popup'

export interface DateFieldProps extends Omit<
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

export function DesktopDateField({
  value,
  onChange,
  earliest,
  ref,
  disabled,
  ...props
}: DateFieldProps) {
  const { controlRef, popupRef, open, setOpen, closeOnTab } = usePopup<HTMLInputElement>()
  useImperativeHandle(ref, () => controlRef.current!)

  return (
    <CalendarPopover
      controlRef={controlRef}
      popupRef={popupRef}
      open={open}
      setOpen={setOpen}
      closeOnTab={closeOnTab}
      value={value}
      onChange={onChange}
      earliest={earliest}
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
    </CalendarPopover>
  )
}
