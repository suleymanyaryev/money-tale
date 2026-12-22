import type { CurrencyCode } from '@/shared/money/currencies'

/** The rate list, in the order of the start days, and the main currency its rates are in. */
export interface RateList {
  main: CurrencyCode
  entries: { currency: CurrencyCode; rate: number; startDate: string }[]
}

/** Missing when the list has none for the date. */
export const listRate = ({ main, entries }: RateList, currency: CurrencyCode, date: string) =>
  currency === main
    ? 1
    : entries.findLast((entry) => entry.currency === currency && entry.startDate <= date)?.rate

/** `rate:19.5` for a stored rate that is not the list's for the date of the row, which was typed. */
export const typedRateText = (
  { rate, date }: { rate: number | null; date: string },
  currency: CurrencyCode,
  rates: RateList,
) => (rate === null || rate === listRate(rates, currency, date) ? '' : `rate:${rate}`)
