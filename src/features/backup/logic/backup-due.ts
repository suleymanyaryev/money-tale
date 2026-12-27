import { calendarDate } from '@/shared/date/calendar-date'

const aDay = 24 * 60 * 60 * 1000

export const isOfferDue = (lastBackupAt: string | undefined, now: Date) =>
  lastBackupAt === undefined || now.getTime() - Date.parse(lastBackupAt) > aDay

/** An app that lost its data is empty, and must not write that over a good file. */
export const isAutomaticBackupDue = ({
  changed,
  holdsData,
}: {
  changed: boolean
  holdsData: boolean
}) => changed && holdsData

export const defaultReminderDays = 7

/** Four digits at most, which is past any use. */
export const isReminderDays = (text: string) => /^[1-9]\d{0,3}$/.test(text)

/** As stored: a number of days or `off`, and nothing until it is set. */
export const readReminderDays = (stored: string | null | undefined) =>
  stored === 'off' ? 'off' : Number(stored ?? defaultReminderDays)

/** Calendar days on this device, so that a backup of last evening is a day old today. */
export const daysSince = (moment: string, today: string) =>
  (Date.parse(today) - Date.parse(calendarDate(new Date(moment)))) / aDay

interface Stored {
  days: string | null
  changed: string | null
  lastBackupAt: string | null
  createdAt: string | null
  /** 0 while there is no wallet and no transaction, and so nothing to back up. */
  holdsData: number
}

export function isReminderDue(
  { days, changed, lastBackupAt, createdAt, holdsData }: Stored,
  today: string,
) {
  const reminderDays = readReminderDays(days)
  const since = lastBackupAt ?? createdAt
  return (
    holdsData === 1 &&
    reminderDays !== 'off' &&
    changed === '1' &&
    since !== null &&
    daysSince(since, today) > reminderDays
  )
}
