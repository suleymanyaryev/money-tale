import { describe, expect, it } from 'vitest'
import { sumAmount } from './sum-amount'

describe('sumAmount', () => {
  it.each([
    ['1,000+250', 125_000],
    ['250+1,840.50', 209_050],
  ])('adds the grouped numbers of %j', (text, minor) => {
    expect(sumAmount(text, 'TMT')).toEqual({ ok: true, minor })
  })
})
