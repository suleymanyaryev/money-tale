import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import { editableAmount, parseAmount } from '@/shared/money/money'

type SignedAmount =
  { ok: true; minor: number; direction: MoneyDirection } | { ok: false; reason: string }

/** The amount of a debt transaction, whose sign says which way the money moved. */
export function readSignedAmount(typed: string, currency: CurrencyCode): SignedAmount {
  if (!/^[+\-−]/.test(typed)) {
    return { ok: false, reason: 'Add a sign: -500 is money out, +500 is money in.' }
  }
  const unsigned = typed.slice(1)
  if (/[+\-−]/.test(unsigned)) {
    return {
      ok: false,
      reason: 'A debt transaction takes one amount after its sign, not a sum.',
    }
  }
  const amount = parseAmount(unsigned, currency)
  return amount.ok ? { ...amount, direction: typed.startsWith('+') ? 'in' : 'out' } : amount
}

export const editableSignedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${editableAmount(minor, currency)}`
