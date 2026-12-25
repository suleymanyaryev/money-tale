import { DayPicker } from 'react-day-picker'
import { calendarDate, dayText } from '@/shared/date/calendar-date'

interface CalendarProps {
  selected: Date | undefined
  /** The days before it cannot be chosen. */
  earliest: Date | undefined
  onSelect: (day: Date) => void
}

const arrowClass =
  'grid size-7 place-items-center rounded-ui hover:bg-tint aria-disabled:opacity-40'

export function Calendar({ selected, earliest, onSelect }: CalendarProps) {
  return (
    <DayPicker
      mode="single"
      autoFocus
      required
      selected={selected}
      onSelect={onSelect}
      defaultMonth={selected}
      startMonth={earliest}
      disabled={earliest && { before: earliest }}
      weekStartsOn={1}
      showOutsideDays
      navLayout="around"
      labels={{
        labelDayButton: (day, { today }) =>
          `${today ? 'Today, ' : ''}${dayText(calendarDate(day))}`,
      }}
      classNames={{
        month: 'grid grid-cols-[auto_1fr_auto] items-center gap-y-1.5',
        month_caption: 'text-center font-semibold',
        button_previous: arrowClass,
        button_next: arrowClass,
        chevron: 'size-4 fill-muted',
        month_grid: 'col-span-3',
        weekday: 'size-8 text-[11px] font-normal text-muted',
        day: 'group p-0',
        day_button:
          'size-8 rounded-ui tabular-nums group-data-outside:text-muted group-data-today:font-bold group-data-today:ring-1 group-data-today:ring-field group-data-today:ring-inset not-disabled:hover:bg-tint group-data-selected:bg-accent! group-data-selected:font-bold group-data-selected:text-on-accent! disabled:pointer-events-none disabled:opacity-40',
      }}
    />
  )
}
