import type { CurrencyCode } from './currencies'
import { formatAmount } from './money'

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)} ${currency}`

export const unsignedAmount = (minor: number, currency: CurrencyCode) =>
  `${formatAmount(Math.abs(minor), currency)} ${currency}`
