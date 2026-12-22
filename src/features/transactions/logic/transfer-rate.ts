import type { CurrencyCode } from '@/shared/money/currencies'
import { impliedRate } from '@/shared/money/money'

/** One unit of the currency `of` is `rate` units of the currency `in`. */
export interface TransferRate {
  of: CurrencyCode
  in: CurrencyCode
  rate: number
}

export interface Side {
  currency: CurrencyCode
  /** Unsigned minor units. */
  amount: number
}

/** The rate is main currency per one unit of the other, or, with neither in it, per one unit that left. */
export function transferRate(out: Side, into: Side, mainCurrency: CurrencyCode): TransferRate {
  const [one, other] = out.currency === mainCurrency ? [into, out] : [out, into]
  return {
    of: one.currency,
    in: other.currency,
    rate: impliedRate(other.amount, other.currency, one.amount, one.currency),
  }
}

export const transferRateText = (exchange: TransferRate) =>
  `1 ${exchange.of} = ${exchange.rate} ${exchange.in}`
