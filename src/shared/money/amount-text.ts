import type { CurrencyCode } from './currencies'
import { formatAmount, formatWhole } from './money'

export const minusOnlyAmount = (minor: number, currency: CurrencyCode) =>
  `${formatAmount(minor, currency)} ${currency}`

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${minusOnlyAmount(minor, currency)}`

export const unsignedAmount = (minor: number, currency: CurrencyCode) =>
  minusOnlyAmount(Math.abs(minor), currency)

/** With no currency, for a page whose numbers are all in the main one. */
export function signedWhole(minor: number, currency: CurrencyCode) {
  const text = formatWhole(minor, currency)
  return text !== '0' && minor > 0 ? `+${text}` : text
}
