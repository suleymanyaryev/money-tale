import { describe, expect, it } from 'vitest'
import { daysSince, isAutomaticBackupDue, isOfferDue, isReminderDue } from './backup-due'

const now = new Date('2026-12-20T18:00:00.000Z')

describe('the offer on leaving the entering place', () => {
  it('is due when there is no backup yet', () => {
    expect(isOfferDue(undefined, now)).toBe(true)
  })

  it('is due when the last backup is older than a day', () => {
    expect(isOfferDue('2026-12-19T17:59:00.000Z', now)).toBe(true)
  })

  it('is not due when the last backup is a day old or newer', () => {
    expect(isOfferDue('2026-12-19T18:00:00.000Z', now)).toBe(false)
    expect(isOfferDue('2026-12-20T17:00:00.000Z', now)).toBe(false)
  })
})

/** The local time on the device, as it is stored. */
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString()

describe('the reminder', () => {
  const stored = { days: null, changed: '1', lastBackupAt: at(1), createdAt: at(1), holdsData: 1 }

  it('is due when something changed and the last backup is older than 7 days', () => {
    expect(isReminderDue(stored, '2026-12-09')).toBe(true)
  })

  it('is not due while the last backup is recent enough', () => {
    expect(isReminderDue(stored, '2026-12-08')).toBe(false)
  })

  it('counts days on the device calendar, whatever the time of day', () => {
    expect(daysSince(at(1, 23), '2026-12-02')).toBe(1)
    expect(daysSince(at(1, 0), '2026-12-01')).toBe(0)
  })

  it('is due after the set number of days', () => {
    expect(isReminderDue({ ...stored, days: '30' }, '2026-12-31')).toBe(false)
    expect(isReminderDue({ ...stored, days: '1' }, '2026-12-03')).toBe(true)
  })

  it('is never due when it is off', () => {
    expect(isReminderDue({ ...stored, days: 'off' }, '2027-12-09')).toBe(false)
  })

  it.each([null, '0'])(
    'is not due when nothing changed (%s), however old the backup',
    (changed) => {
      expect(isReminderDue({ ...stored, changed }, '2027-12-09')).toBe(false)
    },
  )

  it('is never due while the app holds no data, however old it is', () => {
    expect(isReminderDue({ ...stored, holdsData: 0, lastBackupAt: null }, '2027-12-09')).toBe(false)
  })

  it('counts from the day the data began when there is no backup yet', () => {
    const never = { ...stored, lastBackupAt: null, createdAt: at(10) }

    expect(isReminderDue(never, '2026-12-17')).toBe(false)
    expect(isReminderDue(never, '2026-12-18')).toBe(true)
  })
})

describe('isAutomaticBackupDue', () => {
  it.each([
    ['is due after a change in an app with data', true, true, true],
    ['is not due when nothing changed', false, true, false],
    ['is not due while the app is empty', true, false, false],
  ])('%s', (_, changed, holdsData, due) => {
    expect(isAutomaticBackupDue({ changed, holdsData })).toBe(due)
  })
})
