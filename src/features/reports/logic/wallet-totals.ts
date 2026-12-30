import type { CurrencyCode } from '@/shared/money/currencies'
import { listRate, type RateList } from '@/shared/money/list-rate'
import { convertMinor } from '@/shared/money/money'

export interface WalletBalance {
  walletId: string
  currency: CurrencyCode
  openingBalance: number
  /** A month with a transaction of the wallet, as `2026-12`. Null for a wallet that has none. */
  month: string | null
  /** At the end of that month. */
  balance: number
}

export interface WalletTotals {
  /** In the main currency. The point of the current month is today. */
  points: { month: string; isToday: boolean; amount: number }[]
  /** Each currency that is left out of a point for want of a rate, with the last such month. */
  missing: { currency: CurrencyCode; month: string }[]
}

/** What all wallets hold at the end of each month. `balances` are in the order of their months. */
export function walletTotalsOf(
  balances: WalletBalance[],
  rates: RateList,
  { months, today }: { months: string[]; today: string },
): WalletTotals {
  const wallets = Map.groupBy(balances, ({ walletId }) => walletId)
  const missing = new Map<CurrencyCode, string>()

  const points = months.map((month) => {
    const isToday = month === today.slice(0, 7)
    // Dates compare as text, and no day sorts after the 31st.
    const date = isToday ? today : `${month}-31`
    let amount = 0
    for (const rows of wallets.values()) {
      const { currency, openingBalance } = rows[0]!
      // Today has what is dated later too, as the balances on the Wallets page do.
      const last = rows.findLast((row) => isToday || (row.month ?? '') <= month)
      const balance = last?.balance ?? openingBalance
      const rate = listRate(rates, currency, date)
      if (rate !== undefined) {
        amount += convertMinor(balance, rate)
      } else if (balance !== 0) {
        missing.set(currency, month)
      }
    }
    return { month, isToday, amount }
  })
  return { points, missing: [...missing].map(([currency, month]) => ({ currency, month })) }
}
