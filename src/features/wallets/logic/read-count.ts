import type { CurrencyCode } from '@/shared/money/currencies'
import { sumAmount } from '@/shared/money/sum-amount'

export type ReadCount =
  { ok: true; counted: number; difference: number } | { ok: false; reason: string }

export function readCount(text: string, balance: number, currency: CurrencyCode): ReadCount {
  // An amount left empty reads as zero, which here would empty the wallet.
  if (!/\d/.test(text)) {
    return { ok: false, reason: 'Type a number, such as 1840.50.' }
  }
  const counted = sumAmount(text, currency)
  return counted.ok
    ? { ok: true, counted: counted.minor, difference: counted.minor - balance }
    : counted
}
