/** The day on the device calendar as `2026-12-20`. The UTC day differs in Turkmenistan until 05:00. */
export function calendarDate(moment: Date) {
  const month = String(moment.getMonth() + 1).padStart(2, '0')
  const day = String(moment.getDate()).padStart(2, '0')
  return `${moment.getFullYear()}-${month}-${day}`
}

export const dayText = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** A stored time, as the device clock reads it. */
export const dateTimeText = (moment: string) =>
  new Date(moment).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })
