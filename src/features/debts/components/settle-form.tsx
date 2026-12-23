import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useToday } from '@/shared/date/use-today'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { checkResolver } from '@/shared/form/check-resolver'
import { editableAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import type { Balance } from '../logic/balance-words'
import { checkSettleForm, type SettleDraft, type SettleValues } from '../logic/settle-form'
import { useOpenForm } from '../stores/open-form'

interface SettleFormProps {
  name: string
  balance: Balance
  /** The active wallets of the currency of the balance. */
  wallets: { id: string; name: string }[]
  onSettle: (draft: SettleDraft) => Promise<void>
  onCancel: () => void
}

export function SettleForm({
  name,
  balance: { currency, debt },
  wallets,
  onSettle,
  onCancel,
}: SettleFormProps) {
  const open = useOpenForm((state) => state.open)
  const today = useToday()
  const proposed: SettleValues = {
    walletId: wallets[0]?.id ?? '',
    amount: editableAmount(Math.abs(debt), currency),
    date: today,
    note: '',
  }
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<SettleValues, unknown, SettleDraft>({
    // An amount the user has not touched stays what is left, which another tab may change.
    values: proposed,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver((values: SettleValues) => checkSettleForm(values, currency)),
    reValidateMode: 'onSubmit',
  })

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => setFocus('amount', { shouldSelect: true }), [open, setFocus])

  const submit = handleSubmit(async (draft) => {
    try {
      await onSettle(draft)
    } catch (error) {
      if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error('Could not record the repayment', error)
        setError('root', { message: 'The repayment could not be recorded. Try again.' })
      }
    }
  })

  const title = debt > 0 ? `${name} pays you back` : `You pay ${name} back`
  return (
    <form
      aria-label={title}
      onChange={() => clearErrors()}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onCancel()
        }
      }}
      className="mt-2 grid gap-3 rounded-xl border border-edge bg-surface p-3"
    >
      <h3 className="text-sm font-semibold wrap-anywhere">{title}</h3>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        {/* Without `defaultValue` the select reads as edited and keeps its first option on mount. */}
        <Select
          label={debt > 0 ? 'Into wallet' : 'From wallet'}
          defaultValue={proposed.walletId}
          {...register('walletId')}
        >
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name}
            </option>
          ))}
        </Select>
        <TextField
          label={`Amount, ${currency}`}
          autoComplete="off"
          inputMode="decimal"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <TextField label="Date" type="date" {...register('date')} />
        <TextField label="Note" autoComplete="off" {...register('note')} />
      </div>
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button primary type="submit" disabled={isSubmitting}>
          Record
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
        <span className="text-xs text-muted">Enter saves, Esc cancels.</span>
      </div>
    </form>
  )
}
