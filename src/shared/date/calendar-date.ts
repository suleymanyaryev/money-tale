/** The day on the device calendar as `2026-12-20`. The UTC day differs in Turkmenistan until 05:00. */
export function calendarDate(moment: Date) {
  const month = String(moment.getMonth() + 1).padStart(2, '0')
  const day = String(moment.getDate()).padStart(2, '0')
  return `${moment.getFullYear()}-${month}-${day}`
}

/** Midnight of the day on the device, or undefined when the text is not a real day as `2026-12-20`. */
export function readCalendarDate(text: string) {
  const [year, month, day] = text.split('-').map(Number)
  const moment = new Date(year!, month! - 1, day)
  return calendarDate(moment) === text ? moment : undefined
}

export const whyNotDate = (text: string) =>
  readCalendarDate(text) ? undefined : 'Type a date, such as 2026-12-18.'

export const dayText = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

export const dateTimeText = (moment: string) =>
  new Date(moment).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
