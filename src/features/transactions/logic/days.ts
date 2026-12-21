import { calendarDate } from '@/shared/date/calendar-date'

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
