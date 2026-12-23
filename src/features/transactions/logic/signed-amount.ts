import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount, parseAmount } from '@/shared/money/money'

type Reading = { ok: true; minor: number; direction: 'in' | 'out' } | { ok: false; reason: string }

/** The amount of a debt transaction, whose direction is typed as a sign. */
export function readSignedAmount(typed: string, currency: CurrencyCode): Reading {
  if (!/^[+-]/.test(typed)) {
    return { ok: false, reason: 'Add a sign: -500 is money out, +500 is money in.' }
  }
  const unsigned = typed.slice(1)
  if (/[+-]/.test(unsigned)) {
    return {
      ok: false,
      reason: 'A debt transaction takes one amount after its sign, not a sum.',
    }
  }
  const amount = parseAmount(unsigned, currency)
  return amount.ok
    ? { ok: true, minor: amount.minor, direction: typed.startsWith('+') ? 'in' : 'out' }
    : amount
}

/** For a text field: what `readSignedAmount` reads back to the same amount. */
export const editableSigned = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${editableAmount(minor, currency)}`
