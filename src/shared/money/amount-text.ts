import type { CurrencyCode } from './currencies'
import { formatAmount } from './money'

export const minusOnlyAmount = (minor: number, currency: CurrencyCode) =>
  `${formatAmount(minor, currency)} ${currency}`

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${minusOnlyAmount(minor, currency)}`

export const unsignedAmount = (minor: number, currency: CurrencyCode) =>
  minusOnlyAmount(Math.abs(minor), currency)
