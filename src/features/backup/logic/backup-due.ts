import { calendarDate } from '@/shared/date/calendar-date'

const aDay = 24 * 60 * 60 * 1000

export const isOfferDue = (rowsEntered: boolean, lastBackupAt: string | undefined, now: Date) =>
  rowsEntered && (lastBackupAt === undefined || now.getTime() - Date.parse(lastBackupAt) > aDay)

/** As stored: a number of days or `off`, and nothing until it is set. */
export const readReminderDays = (stored: string | null | undefined) =>
  stored === 'off' ? 'off' : Number(stored ?? 7)

/** Calendar days on this device, so that a backup of last evening is a day old today. */
export const daysSince = (moment: string, today: string) =>
  (Date.parse(today) - Date.parse(calendarDate(new Date(moment)))) / aDay

interface Stored {
  days: string | null
  changed: string | null
  lastBackupAt: string | null
  createdAt: string | null
}

export function isReminderDue({ days, changed, lastBackupAt, createdAt }: Stored, today: string) {
  const reminderDays = readReminderDays(days)
  const since = lastBackupAt ?? createdAt
  return (
    reminderDays !== 'off' &&
    changed === '1' &&
    since !== null &&
    daysSince(since, today) > reminderDays
  )
}
