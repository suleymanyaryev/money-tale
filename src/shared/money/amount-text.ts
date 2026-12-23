import type { CurrencyCode } from './currencies'
import { formatAmount } from './money'

export const signedNumber = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)}`

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${signedNumber(minor, currency)} ${currency}`

export const unsignedAmount = (minor: number, currency: CurrencyCode) =>
  `${formatAmount(Math.abs(minor), currency)} ${currency}`
