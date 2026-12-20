import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'
import { checkRateForm, type RateDraft, type RateValues } from '../logic/rate-form'
import { formatDate, ratesAround } from '../logic/rates'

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
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RateValues, unknown, RateDraft>({
    // Until the user picks a date it follows today, which moves on at midnight.
    values: { currency, rate: '', startDate: today },
    resetOptions: { keepDirtyValues: true },
    resolver: checkResolver(checkRateForm),
    reValidateMode: 'onSubmit',
  })
  // A currency with no rate valid today keeps its fields open, also when a later rate exists.
  const open = changing || !current

  const close = () => {
    setChanging(false)
    // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
    // each field's `register` result, so the fields have to keep their refs.
    reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
  }

  const submit = handleSubmit(async (draft) => {
    try {
      await onSave(draft)
      close()
    } catch (error) {
      console.error('Could not save the rate', error)
      setError('root', { message: 'The rate could not be saved. Try again.' })
    }
  })

  const sorted = rates.toSorted((a, b) => b.startDate.localeCompare(a.startDate))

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
        <form
          aria-label={`${currency} rate`}
          className="mt-3 grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          onChange={() => clearErrors(['rate', 'startDate'])}
          onSubmit={(event) => void submit(event)}
        >
          <TextField
            label={`${mainCurrency} for 1 ${currency}`}
            inputMode="decimal"
            autoComplete="off"
            placeholder="19.5"
            autoFocus={changing || focusRate}
            error={errors.rate?.message}
            {...register('rate')}
          />
          <TextField
            label="Starts on"
            type="date"
            error={errors.startDate?.message}
            {...register('startDate')}
          />
          <div className="flex gap-2 sm:mt-7">
            <Button primary type="submit">
              Save
            </Button>
            {current && <Button onClick={close}>Cancel</Button>}
          </div>
          {errors.root && (
            <p role="alert" className="text-danger sm:col-span-3">
              {errors.root.message}
            </p>
          )}
        </form>
      )}

      {sorted.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">All rates ({sorted.length})</summary>
          <ul className="mt-1">
            {sorted.map(({ id, rate: value, startDate: from }) => (
              <li key={id} className="flex gap-3 border-b border-edge py-2 last:border-0">
                <span className="w-16 tabular-nums">{value}</span>
                <span className="flex-1 text-muted">from {formatDate(from)}</span>
                <Button
                  aria-label={`Delete the rate from ${formatDate(from)}`}
                  onClick={() => onDelete(id)}
                >
                  Delete
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
