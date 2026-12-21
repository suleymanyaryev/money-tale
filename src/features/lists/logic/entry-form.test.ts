import { describe, expect, it } from 'vitest'
import { checkEntryForm } from './entry-form'

const values = (name: string, startDate = '', endDate = '') => ({ name, startDate, endDate })

it('trims the name', () => {
  expect(checkEntryForm(values('  My wife '))).toEqual({
    ok: true,
    draft: { name: 'My wife', startDate: null, endDate: null },
  })
})

it.each(['', ' '.repeat(3)])('asks for a name when it is %j', (name) => {
  expect(checkEntryForm(values(name))).toEqual({ ok: false, errors: { name: 'Type a name.' } })
})

describe('the dates of an event', () => {
  it.each([
    ['a start only', '2026-11-02', '', '2026-11-02', null],
    ['an end only', '', '2026-11-20', null, '2026-11-20'],
    ['both', '2026-11-02', '2026-11-20', '2026-11-02', '2026-11-20'],
    ['both on one day', '2026-11-02', '2026-11-02', '2026-11-02', '2026-11-02'],
  ])('takes %s, and an empty field as none', (_, start, end, startDate, endDate) => {
    expect(checkEntryForm(values('Trip', start, end))).toEqual({
      ok: true,
      draft: { name: 'Trip', startDate, endDate },
    })
  })

  it('refuses an end before the start, under the end field', () => {
    expect(checkEntryForm(values('Trip', '2026-11-02', '2026-11-01'))).toEqual({
      ok: false,
      errors: { endDate: 'The end cannot be before the start.' },
    })
  })
})
