import { useState } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { ratesQuery } from '@/db/rates'
import { transactionsExistQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '../hooks/use-main-currency'
import { useSaveMainCurrency } from '../hooks/use-save-main-currency'
import { CurrencyOptions } from './currency-options'

export function MainCurrencySettings() {
  const saved = useMainCurrency()?.code
  const {
    failed,
    message = 'The main currency could not be saved. Try again.',
    save,
  } = useSaveMainCurrency()
  const hasRates = (useLiveQuery(ratesQuery)?.length ?? 0) > 0
  const hasTransactions = (useLiveQuery(transactionsExistQuery)?.length ?? 0) > 0
  const locked = hasRates || hasTransactions
  // Shown only while saving, so a change from another tab is not hidden behind it.
  const [pending, setPending] = useState<CurrencyCode>()

  const choose = async (code: CurrencyCode) => {
    setPending(code)
    await save(code)
    setPending((current) => (current === code ? undefined : current))
  }

  return (
    <fieldset aria-busy={pending !== undefined} className="grid max-w-sm gap-2">
      <legend className="mb-2 font-semibold">Main currency</legend>
      <CurrencyOptions
        value={pending ?? saved}
        disabled={locked}
        onChange={(code) => void choose(code)}
      />
      {hasTransactions ? (
        <p className="text-sm text-muted">
          Locked because transactions are saved, and each keeps its amount in {saved}.
        </p>
      ) : (
        hasRates && (
          <p className="text-sm text-muted">
            Locked while rates are saved, because every rate is counted in {saved}. Delete the rates
            first to change it.
          </p>
        )
      )}
      {failed && (
        <p role="alert" className="text-danger">
          {message}
        </p>
      )}
    </fieldset>
  )
}
