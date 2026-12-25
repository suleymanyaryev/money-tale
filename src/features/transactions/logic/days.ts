import { calendarDate, readCalendarDate } from '@/shared/date/calendar-date'

/** A calendar day at local midnight, so the weekday and the day number are the typed ones. */
export const dateOf = (date: string) => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day)
}

export function shiftDay(date: string, days: number) {
  const moment = dateOf(date)
  moment.setDate(moment.getDate() + days)
  return calendarDate(moment)
}

export const dayHeading = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

export const isRealDay = (date: string) => readCalendarDate(date) !== undefined

/** `YYYY-MM-DD`, or `MM-DD` as the latest such day not after today. Undefined when it is no day. */
export function readDay(typed: string, today: string) {
  const short = /^\d{2}-\d{2}$/.test(typed)
  // Back as far as the last 29 February.
  const thisYear = Number(today.slice(0, 4))
  const candidates = short
    ? Array.from({ length: 8 }, (_, back) => `${thisYear - back}-${typed}`)
    : [typed]
  return candidates.find((day) => isRealDay(day) && (!short || day <= today))
}
