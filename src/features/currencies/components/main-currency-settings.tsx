import { useState } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { ratesQuery } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '../hooks/use-main-currency'
import { useSaveMainCurrency } from '../hooks/use-save-main-currency'
import { CurrencyOptions } from './currency-options'

export function MainCurrencySettings() {
  const saved = useMainCurrency()?.code
  const { failed, save } = useSaveMainCurrency()
  const locked = (useLiveQuery(ratesQuery)?.length ?? 0) > 0
  const [chosen, setChosen] = useState<{ code: CurrencyCode; replaces: CurrencyCode | undefined }>()
  // The choice stays on screen until the database reports a change, so the row does not jump back.
  const pending = chosen?.replaces === saved ? chosen?.code : undefined

  const choose = async (code: CurrencyCode) => {
    const choice = { code, replaces: saved }
    setChosen(choice)
    const stored = await save(code)
    if (!stored) setChosen((current) => (current === choice ? undefined : current))
  }

  return (
    <fieldset aria-busy={pending !== undefined} className="grid max-w-sm gap-2">
      <legend className="mb-2 font-semibold">Main currency</legend>
      <CurrencyOptions
        value={pending ?? saved}
        disabled={locked}
        onChange={(code) => void choose(code)}
      />
      {locked && (
        <p className="text-sm text-muted">
          Locked while rates are saved, because every rate is counted in {saved}. Delete the rates
          first to change it.
        </p>
      )}
      {failed && (
        <p role="alert" className="text-danger">
          The main currency could not be saved. Try again.
        </p>
      )}
    </fieldset>
  )
}
