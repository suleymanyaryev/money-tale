import { Popover } from '@base-ui/react/popover'
import { weekdayText } from '@/shared/date/calendar-date'
import { CalendarPopover, keepFocus } from './calendar-popover'
import { DateField } from './date-field'
import { useDesktop } from './use-desktop'
import { usePopup } from './use-popup'

interface DateButtonProps {
  id?: string
  label: string
  /** As `2026-12-20`. */
  value: string
  onChange: (value: string) => void
}

export function DateButton(props: DateButtonProps) {
  return useDesktop() ? <DesktopDateButton {...props} /> : <DateField hideLabel {...props} />
}

function DesktopDateButton({ id, label, value, onChange }: DateButtonProps) {
  const { controlRef, popupRef, open, setOpen, closeOnTab } = usePopup<HTMLButtonElement>()
  const text = weekdayText(value)
  return (
    <CalendarPopover
      controlRef={controlRef}
      popupRef={popupRef}
      open={open}
      setOpen={setOpen}
      closeOnTab={closeOnTab}
      value={value}
      onChange={onChange}
    >
      <Popover.Trigger
        ref={controlRef}
        id={id}
        aria-label={`${label}: ${text}`}
        onMouseDown={keepFocus}
        className="min-h-8 min-w-28 rounded-ui border border-field bg-surface px-2 font-semibold whitespace-nowrap tabular-nums hover:bg-tint"
      >
        {text}
      </Popover.Trigger>
    </CalendarPopover>
  )
}
