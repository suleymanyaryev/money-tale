import { describe, expect, it } from 'vitest'
import { isOfferDue } from './backup-due'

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
