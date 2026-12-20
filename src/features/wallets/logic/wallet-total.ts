import { convertMinor } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'

interface Balance {
  currency: CurrencyCode
  balance: number
  archived: number
}

interface RateOn {
  currency: CurrencyCode
  rate: number
}

/**
 * `values` matches `wallets` one to one, with no value when the currency has no rate.
 * Each value is rounded on its own and the total is their sum, so the list adds up.
 */
export function walletsTotal(wallets: Balance[], rates: RateOn[], mainCurrency: CurrencyCode) {
  let total = 0
  const missing: CurrencyCode[] = []
  const values = wallets.map(({ currency, balance, archived }) => {
    const rate = rates.find((valid) => valid.currency === currency)?.rate
    let line: { value?: number; rate?: number } = {}
    if (currency === mainCurrency) {
      line = { value: balance }
    } else if (rate !== undefined) {
      line = { value: convertMinor(balance, rate), rate }
    }
    if (!archived) {
      if (line.value !== undefined) {
        total += line.value
      } else if (!missing.includes(currency)) {
        missing.push(currency)
      }
    }
    return line
  })
  return { total, values, missing }
}
