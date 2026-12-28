import { expect, it } from 'vitest'
import { minusOnlyAmount } from './amount-text'

it.each([
  [-184_050, '−1,840.50 TMT'],
  [184_050, '1,840.50 TMT'],
  [0, '0.00 TMT'],
])('writes %d with its code, and a sign only for a minus', (minor, text) => {
  expect(minusOnlyAmount(minor, 'TMT')).toBe(text)
})
