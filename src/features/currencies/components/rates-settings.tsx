import { useEffect, useState } from 'react'
import { ratesQuery, saveRate } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { usedCurrenciesQuery } from '@/db/wallets'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { useToday } from '@/shared/date/use-today'
import { Button } from '@/shared/ui/button'
import { useMainCurrency } from '../hooks/use-main-currency'
import { deleteRateWithUndo } from '../utils/delete-rate'
import { RateCard } from './rate-card'

export function RatesSettings() {
  const main = useMainCurrency()
  const rates = useLiveQuery(ratesQuery)
  const used = useLiveQuery(usedCurrenciesQuery)
  const today = useToday()
  const [opened, setOpened] = useState<CurrencyCode[]>([])
  const loaded = Boolean(main && rates && used)
  // The router scrolls to the hash before the rates are read, when this section is not there yet.
  useEffect(() => {
    if (loaded && location.hash === '#rates') {
      document.querySelector('#rates')?.scrollIntoView()
    }
  }, [loaded])
  if (!main || !rates || !used) {
    return null
  }

  const usedCodes = new Set(used.map(({ currency }) => currency))
  const shown = currencies
    .map(({ code }) => code)
    .filter(
      (code) =>
        code !== main.code &&
        (usedCodes.has(code) ||
          opened.includes(code) ||
          rates.some(({ currency }) => currency === code)),
    )
    // The currencies of the wallets come first: they are the ones that need a rate.
    .toSorted((a, b) => Number(usedCodes.has(b)) - Number(usedCodes.has(a)))
  const others = currencies.filter(({ code }) => code !== main.code && !shown.includes(code))

  return (
    <section id="rates" aria-labelledby="rates-title">
      <h2 id="rates-title" className="mb-2 font-semibold">
        Rates
      </h2>
      <p className="mb-3 text-sm text-muted">
        What one unit of a currency is worth in {main.code}, from the day the rate starts. Totals
        use the rate valid today.
      </p>
      <div className="grid gap-3">
        {shown.map((code, index) => (
          <RateCard
            key={code}
            currency={code}
            mainCurrency={main.code}
            rates={rates.filter(({ currency }) => currency === code)}
            today={today}
            focusRate={opened.includes(code)}
            hasKey={index === 0}
            onDelete={(id) => void deleteRateWithUndo(id)}
            onSave={saveRate}
          />
        ))}
      </div>
      {others.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-muted">
          Add a rate for:
          {others.map(({ code }) => (
            <Button key={code} onClick={() => setOpened([...opened, code])}>
              {code}
            </Button>
          ))}
        </div>
      )}
    </section>
  )
}
