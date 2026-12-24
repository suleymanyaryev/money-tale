import type { CurrencyCode } from '@/shared/money/currencies'
import { convertMinor, divideMinor } from '@/shared/money/money'
import { transferRate, transferRateText, type Side } from './transfer-rate'
import { listRate, type RateList } from '@/shared/money/list-rate'

export interface Exchange {
  date: string
  out: Side
  into: Side
  typedRate?: number
}

interface RateOffer {
  currency: CurrencyCode
  rate: number
  startDate: string
  text: string
}

/** Missing when the exchange says nothing new about the rate list. */
export function rateOffer(
  { date, out, into, typedRate }: Exchange,
  rates: RateList,
): RateOffer | undefined {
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
  // Amounts are whole minor units. Rounding can hide how a typed rate differs, so it is compared as
  // it is, and two typed amounts seldom divide back to the list's rate exactly.
  const isListed =
    listed !== undefined &&
    (typedRate === undefined
      ? convertMinor(other.amount, listed) === inMain.amount ||
        divideMinor(inMain.amount, listed) === other.amount
      : typedRate === listed)
  if (isListed) {
    return
  }
  const rate = typedRate ?? transferRate(out, into, rates.main).rate
  const yours = listed === undefined ? '' : ` (your rate: ${listed})`
  return {
    currency,
    rate,
    startDate: date,
    text: `${transferRateText({ of: currency, in: rates.main, rate })}${yours}. Make it the current rate?`,
  }
}
