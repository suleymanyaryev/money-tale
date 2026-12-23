import { useEffect, useId } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { checkResolver } from '@/shared/form/check-resolver'
import { cn } from '@/shared/lib/cn'
import { signedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { readCount } from '../logic/read-count'
import { Amount } from './amount'

interface CountFormProps {
  wallet: { name: string; currency: CurrencyCode; balance: number }
  /** A new number puts the keyboard in the field again. */
  focusRequest: number
  onCount: (counted: number) => Promise<void>
  onClose: () => void
}

export function CountForm({ wallet, focusRequest, onCount, onClose }: CountFormProps) {
  const id = useId()
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<{ counted: string }, unknown, { counted: number }>({
    defaultValues: { counted: '' },
    resolver: checkResolver(({ counted }: { counted: string }) => {
      const count = readCount(counted, wallet.balance, wallet.currency)
      return count.ok
        ? { ok: true, draft: { counted: count.counted } }
        : { ok: false, errors: { counted: count.reason } }
    }),
    reValidateMode: 'onSubmit',
  })

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => setFocus('counted'), [focusRequest, setFocus])

  const text = useWatch({ control, name: 'counted' })
  const isEmpty = text.trim() === ''
  const count = readCount(text, wallet.balance, wallet.currency)
  const difference = count.ok ? count.difference : 0
  const refused = !isEmpty && !count.ok

  const submit = handleSubmit(async ({ counted }) => {
    try {
      await onCount(counted)
      onClose()
    } catch (error) {
      if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error('Could not record the count', error)
        setError('root', { message: 'The count could not be recorded. Try again.' })
      }
    }
  })

  return (
    <form
      aria-label="Count"
      onChange={() => clearErrors()}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onClose()
        }
      }}
      className="grid gap-3 rounded-xl border border-edge bg-surface p-3"
    >
      <h3 className="text-sm font-semibold">Count {wallet.name}</h3>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
        <dt className="text-muted">The app says</dt>
        <dd className="text-right">
          <Amount minor={wallet.balance} currency={wallet.currency} />
        </dd>
        <dt>
          <label htmlFor={id}>Really in it</label>
        </dt>
        <dd>
          {/* No `inputMode="decimal"`: that keypad has no plus or minus key on an iPhone. */}
          <input
            id={id}
            autoComplete="off"
            placeholder="300+80+20"
            aria-invalid={refused || undefined}
            aria-describedby={`${id}-difference`}
            {...register('counted')}
            className="min-h-11 w-full min-w-0 rounded-ui border border-field bg-surface px-3 text-right tabular-nums aria-invalid:border-danger lg:min-h-9"
          />
        </dd>
        <dt className="text-muted">Difference</dt>
        <dd className="text-right">
          <span
            id={`${id}-difference`}
            role="status"
            className={cn(
              'tabular-nums',
              isEmpty && 'text-muted',
              count.ok && 'font-semibold',
              (refused || difference < 0) && 'text-danger',
              difference > 0 && 'text-good',
            )}
          >
            {isEmpty && '—'}
            {refused && count.reason}
            {count.ok && (difference === 0 ? 'Agrees' : signedAmount(difference, wallet.currency))}
          </span>
        </dd>
      </dl>
      <p className="text-sm text-muted">
        {difference === 0
          ? 'Enter records a correction for the difference, or nothing when they agree.'
          : `Enter records one correction of ${signedAmount(difference, wallet.currency)}, dated today.`}
      </p>
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button primary type="submit" disabled={!count.ok || isSubmitting}>
          Record
        </Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
