import { mainCurrencyQuery } from '@/db/data-settings'
import { useLiveQuery } from '@/db/use-live-query'
import { currencies } from '@/shared/money/currencies'

/** Undefined until the database answers, null when no main currency has been chosen yet. */
export function useMainCurrency() {
  const rows = useLiveQuery(mainCurrencyQuery)
  return rows ? (currencies.find(({ code }) => code === rows[0]?.value) ?? null) : undefined
}
