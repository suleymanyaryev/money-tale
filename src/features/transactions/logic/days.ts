import { calendarDate, dateOf, readCalendarDate } from '@/shared/date/calendar-date'

export function shiftDay(date: string, days: number) {
  const moment = dateOf(date)
  moment.setDate(moment.getDate() + days)
  return calendarDate(moment)
}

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
