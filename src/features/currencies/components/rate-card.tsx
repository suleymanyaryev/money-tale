import { useState } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import type { RateDraft } from '../logic/rate-form'
import { formatDate, ratesAround } from '../logic/rates'
import { AllRates } from './all-rates'
import { RateForm } from './rate-form'

interface RateCardProps {
  currency: CurrencyCode
  mainCurrency: CurrencyCode
  /** Every rate of this currency. */
  rates: { id: string; startDate: string; rate: number }[]
  today: string
  /** Moves the focus to the rate field when the card appears. */
  focusRate?: boolean
  onDelete: (id: string) => void
  onSave: (draft: RateDraft) => Promise<unknown>
}

export function RateCard({
  currency,
  mainCurrency,
  rates,
  today,
  focusRate,
  onDelete,
  onSave,
}: RateCardProps) {
  const { current, next } = ratesAround(rates, today)
  const [changing, setChanging] = useState(false)
  // A currency with no rate valid today keeps its fields open, also when a later rate exists.
  const open = changing || !current

  return (
    <div className="rounded-xl border border-edge bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-lg font-bold">
            {current
              ? `1 ${currency} = ${current.rate} ${mainCurrency}`
              : `${currency} has no rate today`}
          </p>
          <p className="text-sm text-muted">
            {current && `Since ${formatDate(current.startDate)}. `}
            {next
              ? `Changes to ${next.rate} on ${formatDate(next.startDate)}.`
              : !current && `It is left out of the total until it has one.`}
          </p>
        </div>
        {!open && <Button onClick={() => setChanging(true)}>Change rate</Button>}
      </div>

      {open && (
        <RateForm
          currency={currency}
          mainCurrency={mainCurrency}
          today={today}
          autoFocus={changing || focusRate}
          onCancel={current ? () => setChanging(false) : undefined}
          onSaved={() => setChanging(false)}
          onSave={onSave}
        />
      )}

      {rates.length > 0 && <AllRates rates={rates} onDelete={onDelete} />}
    </div>
  )
}
