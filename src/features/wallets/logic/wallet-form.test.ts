import { describe, expect, it } from 'vitest'
import { checkWalletForm } from './wallet-form'

const form = (name: string, balance: string) => checkWalletForm({ name, currency: 'TMT', balance })

describe('checkWalletForm', () => {
  it('gives the draft to save when both are fine', () => {
    expect(form(' Cash ', '12,50')).toEqual({
      ok: true,
      draft: { name: 'Cash', currency: 'TMT', openingBalance: 1250 },
    })
  })

  it('takes an empty balance as zero', () => {
    expect(form('Cash', '')).toEqual({
      ok: true,
      draft: { name: 'Cash', currency: 'TMT', openingBalance: 0 },
    })
  })

  it('refuses an empty name with a reason', () => {
    expect(form('  ', '5')).toEqual({ ok: false, errors: { name: 'Type a name.' } })
  })

  it('refuses an amount with a reason, and names both problems at once', () => {
    expect(form('Cash', '1.840')).toEqual({
      ok: false,
      errors: { balance: 'Use at most 2 decimals.' },
    })
    expect(form('', 'abc')).toEqual({
      ok: false,
      errors: { name: 'Type a name.', balance: 'Type a number, such as 1840.50.' },
    })
  })
})
