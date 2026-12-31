import { Lock } from 'lucide-react'
import { useState } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { InfoTip } from '@/shared/ui/info-tip'
import { SettingRow } from '@/shared/ui/setting-row'
import { attempt } from '@/shared/undo/undo-actions'
import { setMainCurrency } from '@/db/data-settings'
import { ratesQuery } from '@/db/rates'
import { transactionsExistQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '../hooks/use-main-currency'
import { CurrencyOptions } from './currency-options'

/** The first row of the Currencies group, or the list of every currency while it can still change. */
export function MainCurrencySettings() {
  const main = useMainCurrency()
  const rates = useLiveQuery(ratesQuery)
  const transactions = useLiveQuery(transactionsExistQuery)
  // Shown only while saving, so a change from another tab is not hidden behind it.
  const [pending, setPending] = useState<CurrencyCode>()
  if (!main || !rates || !transactions) {
    return null
  }

  const choose = async (code: CurrencyCode) => {
    setPending(code)
    await attempt('Could not save the main currency', () => setMainCurrency(code))
    setPending((current) => (current === code ? undefined : current))
  }

  if (rates.length === 0 && transactions.length === 0) {
    return (
      <fieldset aria-busy={pending !== undefined} className="px-4 py-3">
        <legend className="mb-2 text-muted">Main currency</legend>
        <CurrencyOptions value={pending ?? main.code} onChange={(code) => void choose(code)} />
      </fieldset>
    )
  }
  return (
    <SettingRow
      name="Main currency"
      action={
        <InfoTip
          align="end"
          text={
            transactions.length > 0
              ? `Saved transactions keep their amounts in ${main.code}.`
              : `Every saved rate is counted in ${main.code}. Delete the rates first to change it.`
          }
        >
          <Lock aria-hidden className="size-4" />
          Locked
        </InfoTip>
      }
    >
      {main.code} · {main.name}
    </SettingRow>
  )
}
