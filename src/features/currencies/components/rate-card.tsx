import { useState } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { dayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { changeRateKey } from '../logic/change-rate-key'
import type { RateDraft } from '../logic/rate-form'
import { ratesAround } from '../logic/rates'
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
  /** The key changes the rate of this card. */
  hasKey?: boolean
  onDelete: (id: string) => void
  onSave: (draft: RateDraft) => Promise<unknown>
}

export function RateCard({
  currency,
  mainCurrency,
  rates,
  today,
  focusRate,
  hasKey = false,
  onDelete,
  onSave,
}: RateCardProps) {
  const { current, next } = ratesAround(rates, today)
  const [changing, setChanging] = useState(false)
  // A currency with no rate valid today keeps its fields open, also when a later rate exists.
  const open = changing || !current
  const changeRef = useButtonCommand<HTMLButtonElement>(changeRateKey, hasKey && !open)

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
            {current && `Since ${dayText(current.startDate)}. `}
            {next
              ? `Changes to ${next.rate} on ${dayText(next.startDate)}.`
              : !current && `It is left out of the total until it has one.`}
          </p>
        </div>
        {!open && (
          <Button ref={changeRef} onClick={() => setChanging(true)}>
            Change rate {hasKey && <KeyPill command={changeRateKey.id} />}
          </Button>
        )}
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
