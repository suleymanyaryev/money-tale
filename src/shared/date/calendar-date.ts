/** The day on the device calendar as `2026-12-20`. The UTC day differs in Turkmenistan until 05:00. */
export function calendarDate(moment: Date) {
  const month = String(moment.getMonth() + 1).padStart(2, '0')
  const day = String(moment.getDate()).padStart(2, '0')
  return `${moment.getFullYear()}-${month}-${day}`
}

/** Today on the device. In React, use `useToday`, which moves on at midnight. */
export const today = () => calendarDate(new Date())

/** A calendar day at local midnight, so the weekday and the day number are the written ones. */
export const dateOf = (date: string) => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day)
}

export function readCalendarDate(text: string) {
  const [year, month, day] = text.split('-').map(Number)
  const moment = new Date(year!, month! - 1, day)
  return /^\d{4}-/.test(text) && calendarDate(moment) === text ? moment : undefined
}

/** The month `by` months later, both as `2026-12`. */
export function shiftMonth(month: string, by: number) {
  const [year, number] = month.split('-').map(Number) as [number, number]
  const moved = new Date(year, number - 1 + by, 1)
  return `${moved.getFullYear()}-${String(moved.getMonth() + 1).padStart(2, '0')}`
}

export const whyNotDate = (text: string) =>
  readCalendarDate(text) ? undefined : 'not a date, such as 2026-12-18'

/** `20 Dec 2026` */
export const dayText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** `Sun, 20 Dec 2026` */
export const fullDayText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** `Sun, 20 Dec` */
export const weekdayText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** `Sunday 20 December` */
export const dayHeading = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

/** `20 Dec` */
export const dayMonthText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** `20 Dec`, or `20 Dec 2025` when that is not the year of `from`. */
export const shortDayText = (date: string, from: string) =>
  date.slice(0, 4) === from.slice(0, 4) ? dayMonthText(date) : dayText(date)

/** `Sunday` */
export const weekdayName = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { weekday: 'long' })

/** `December 2026` */
export const monthYearText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

/** `December` */
export const monthName = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { month: 'long' })

/** `Dec 2026` */
export const shortMonthYearText = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })

/** `Dec` */
export const shortMonthName = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { month: 'short' })

export const dateTimeText = (moment: string) =>
  new Date(moment).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
