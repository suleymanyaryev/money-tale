import { describe, expect, it } from 'vitest'
import { formatDate, ratesAround } from './rates'

const rates = [
  { id: 'a', startDate: '2026-06-01', rate: 19.2 },
  { id: 'b', startDate: '2026-11-01', rate: 19.5 },
  { id: 'c', startDate: '2027-01-01', rate: 19.8 },
  { id: 'd', startDate: '2027-04-01', rate: 20 },
]

describe('ratesAround', () => {
  it('has neither when there are no rates', () => {
    expect(ratesAround([], '2026-12-20')).toEqual({ current: undefined, next: undefined })
  })

  it('finds the rate valid today and the first one after it', () => {
    const { current, next } = ratesAround(rates, '2026-12-20')
    expect(current).toEqual(rates[1])
    expect(next).toEqual(rates[2])
  })

  it('counts a rate that starts today as the current one', () => {
    expect(ratesAround(rates, '2026-11-01').current).toEqual(rates[1])
  })

  it('does not count a rate before its start date', () => {
    expect(ratesAround(rates, '2026-10-31').current).toEqual(rates[0])
    expect(ratesAround(rates, '2026-10-31').next?.startDate).toBe('2026-11-01')
  })

  it('has no current rate before the first one, and the first is next', () => {
    const { current, next } = ratesAround(rates, '2026-05-31')
    expect(current).toBeUndefined()
    expect(next).toEqual(rates[0])
  })

  it('has no next rate after the last one', () => {
    expect(ratesAround(rates, '2030-01-01')).toEqual({ current: rates[3], next: undefined })
  })

  it('does not depend on the order of the list', () => {
    expect(ratesAround(rates.toReversed(), '2026-12-20').current).toEqual(rates[1])
  })
})

describe('formatDate', () => {
  it.each([
    ['2026-11-01', '1 Nov 2026'],
    ['2027-01-31', '31 Jan 2027'],
    ['2026-09-05', '5 Sep 2026'],
  ])('writes %s as %s', (date, text) => {
    expect(formatDate(date)).toBe(text)
  })
})
