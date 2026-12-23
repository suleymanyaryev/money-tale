import { describe, expect, it } from 'vitest'
import { daysSince, isOfferDue, isReminderDue } from './backup-due'

const now = new Date('2026-12-20T18:00:00.000Z')

describe('the offer on leaving the entering place', () => {
  it('is due when rows were entered and there is no backup yet', () => {
    expect(isOfferDue(true, undefined, now)).toBe(true)
  })

  it('is due when rows were entered and the last backup is older than a day', () => {
    expect(isOfferDue(true, '2026-12-19T17:59:00.000Z', now)).toBe(true)
  })

  it('is not due when the last backup is a day old or newer', () => {
    expect(isOfferDue(true, '2026-12-19T18:00:00.000Z', now)).toBe(false)
    expect(isOfferDue(true, '2026-12-20T17:00:00.000Z', now)).toBe(false)
  })

  it('is not due when nothing was added or changed, however old the backup', () => {
    expect(isOfferDue(false, undefined, now)).toBe(false)
    expect(isOfferDue(false, '2026-01-01T00:00:00.000Z', now)).toBe(false)
  })
})

/** The local time on the device, as it is stored. */
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString()

describe('the reminder', () => {
  const stored = { days: null, changed: '1', lastBackupAt: at(1), createdAt: at(1) }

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

  it('counts from the day the data began when there is no backup yet', () => {
    const never = { ...stored, lastBackupAt: null, createdAt: at(10) }

    expect(isReminderDue(never, '2026-12-17')).toBe(false)
    expect(isReminderDue(never, '2026-12-18')).toBe(true)
  })
})
