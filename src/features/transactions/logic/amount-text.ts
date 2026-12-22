import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)} ${currency}`

export const unsignedAmount = (minor: number, currency: CurrencyCode) =>
  `${formatAmount(Math.abs(minor), currency)} ${currency}`
