import type { CurrencyCode } from '@/shared/money/currencies'
import type { RateList } from '@/shared/money/list-rate'
import { walletsTotal } from './wallet-total'

interface DebtBalance {
  currency: CurrencyCode
  /** Above zero the person owes the user. */
  debt: number
}

/** Both totals are unsigned, in the main currency. `missing` are the currencies left out of them. */
export function debtTotals(balances: DebtBalance[], rates: RateList, date: string) {
  const { values, missing } = walletsTotal(
    balances.map(({ currency, debt }) => ({ currency, balance: debt, archived: 0 })),
    rates,
    date,
  )
  let owedToYou = 0
  let owedByYou = 0
  for (const { value = 0 } of values) {
    if (value > 0) {
      owedToYou += value
    } else {
      owedByYou -= value
    }
  }
  return { owedToYou, owedByYou, missing }
}
