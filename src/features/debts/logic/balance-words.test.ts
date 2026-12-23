import { expect, it } from 'vitest'
import { balanceWords } from './balance-words'

it('says the direction in words, with no sign', () => {
  expect(balanceWords({ currency: 'TMT', debt: 30_000 })).toBe('owes you 300.00 TMT')
  expect(balanceWords({ currency: 'USD', debt: -10_000 })).toBe('you owe 100.00 USD')
  expect(balanceWords({ currency: 'TMT', debt: 0 })).toBe('nothing owed')
})
