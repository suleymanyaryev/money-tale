import { expect, it } from 'vitest'
import { minusOnlyAmount, signedWhole } from './amount-text'
import { formatShort, formatWhole } from './money'

it.each([
  [-184_050, '−1,840.50 TMT'],
  [184_050, '1,840.50 TMT'],
  [0, '0.00 TMT'],
])('writes %d with its code, and a sign only for a minus', (minor, text) => {
  expect(minusOnlyAmount(minor, 'TMT')).toBe(text)
})

it.each([
  [342_050, '3,421', '+3,421'],
  [342_049, '3,420', '+3,420'],
  [-342_050, '−3,421', '−3,421'],
  [0, '0', '0'],
  [49, '0', '0'],
  [-49, '0', '0'],
])('writes %d in whole units, with no sign on a nought', (minor, plain, signed) => {
  expect(formatWhole(minor, 'TMT')).toBe(plain)
  expect(signedWhole(minor, 'TMT')).toBe(signed)
})

it.each([
  [0, '0'],
  [75, '0.75'],
  [50_000, '500'],
  [150_000, '1.5K'],
  [-2_000_000, '−20K'],
  [250_000_000, '2.5M'],
])('writes %d short, for the axis of a chart', (minor, text) => {
  expect(formatShort(minor, 'TMT')).toBe(text)
})
