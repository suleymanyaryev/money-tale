import { describe, expect, it } from 'vitest'
import { checkRateForm } from './rate-form'

const check = (rate: string, startDate = '2026-12-20') =>
  checkRateForm({ currency: 'USD', rate, startDate })

describe('checkRateForm', () => {
  it.each([
    ['19.5', 19.5],
    ['19,5', 19.5],
    ['  0 .5 ', 0.5],
    ['20', 20],
    ['0.0234', 0.0234],
  ])('reads %j as the rate %d', (text, rate) => {
    expect(check(text)).toEqual({
      ok: true,
      draft: { currency: 'USD', rate, startDate: '2026-12-20' },
    })
  })

  it.each(['0', '0.00', '-1', '-19.5'])('refuses %j as not above zero', (text) => {
    expect(check(text)).toEqual({ ok: false, errors: { rate: 'A rate must be above zero.' } })
  })

  it.each(['', 'abc', '1.2.3', '19,5,1', '1e3', '.', '1.', '+5'])(
    'refuses %j as not a number',
    (text) => {
      expect(check(text)).toEqual({
        ok: false,
        errors: { rate: 'Type a number, such as 19.5.' },
      })
    },
  )

  it('refuses a missing start date', () => {
    expect(check('19.5', '')).toEqual({
      ok: false,
      errors: { startDate: 'Pick the day the rate starts.' },
    })
  })

  it.each(['18.12.2026', '2026-12-32', '18'])('refuses %j as the start date', (text) => {
    expect(check('19.5', text)).toEqual({
      ok: false,
      errors: { startDate: 'Type a date, such as 2026-12-18.' },
    })
  })

  it('names both problems at once', () => {
    expect(check('x', '')).toEqual({
      ok: false,
      errors: { rate: 'Type a number, such as 19.5.', startDate: 'Pick the day the rate starts.' },
    })
  })
})
