import { formatSignedAmount, signedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { isDebt } from './is-debt'

/** Only a debt transaction has its sign typed, so only it shows a plus. */
export function shownAmount(
  row: { amount: number; categoryId: string | null },
  currency: CurrencyCode,
  place: 'cell' | 'details' | 'stored',
) {
  if (isDebt(row)) {
    return place === 'cell'
      ? formatSignedAmount(row.amount, currency)
      : signedAmount(row.amount, currency)
  }
  return place === 'stored'
    ? `${formatAmount(row.amount, currency)} ${currency}`
    : formatAmount(Math.abs(row.amount), currency)
}
