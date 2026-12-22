import type { CurrencyCode } from '@/shared/money/currencies'
import { convertMinor, divideMinor } from '@/shared/money/money'
import { transferRate, transferRateText, type Side } from './transfer-rate'
import { listRate, type RateList } from './list-rate'

export interface Exchange {
  date: string
  out: Side
  into: Side
}

interface RateOffer {
  currency: CurrencyCode
  rate: number
  startDate: string
  text: string
}

/** Missing when the exchange says nothing new about the rate list. */
export function rateOffer({ date, out, into }: Exchange, rates: RateList): RateOffer | undefined {
  const [inMain, other] = out.currency === rates.main ? [out, into] : [into, out]
  const { currency } = other
  if (
    inMain.currency !== rates.main ||
    currency === rates.main ||
    rates.entries.some((entry) => entry.currency === currency && entry.startDate > date)
  ) {
    return
  }
  const listed = listRate(rates, currency, date)
  // Amounts are whole minor units, so an exchange at the list's rate seldom divides back to it exactly.
  if (
    listed !== undefined &&
    (convertMinor(other.amount, listed) === inMain.amount ||
      divideMinor(inMain.amount, listed) === other.amount)
  ) {
    return
  }
  const got = transferRate(out, into, rates.main)
  const yours = listed === undefined ? '' : ` (your rate: ${listed})`
  return {
    currency,
    rate: got.rate,
    startDate: date,
    text: `${transferRateText(got)}${yours}. Make it the current rate?`,
  }
}
