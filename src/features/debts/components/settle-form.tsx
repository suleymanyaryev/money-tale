import { Controller, useForm } from 'react-hook-form'
import { useToday } from '@/shared/date/use-today'
import { checkResolver } from '@/shared/form/check-resolver'
import { editableAmount } from '@/shared/money/money'
import { DateField } from '@/shared/ui/date-field'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { walletOptions, type DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import { checkSettleForm, type SettleDraft, type SettleValues } from '../logic/settle-form'
import { DebtForm } from './debt-form'

interface SettleFormProps {
  name: string
  balance: Balance
  /** The active wallets of the currency of the balance. */
  wallets: DebtWallet[]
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
  const today = useToday()
  const proposed: SettleValues = {
    walletId: wallets[0]?.id ?? '',
    amount: editableAmount(Math.abs(debt), currency),
    date: today,
    note: '',
  }
  const form = useForm<SettleValues, unknown, SettleDraft>({
    // An amount the user has not touched stays what is left, which another tab may change.
    values: proposed,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver((values: SettleValues) => checkSettleForm(values, currency)),
    reValidateMode: 'onSubmit',
  })
  const {
    register,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form

  return (
    <DebtForm
      form={form}
      title={debt > 0 ? `${name} pays you back` : `You pay ${name} back`}
      submitLabel="Record"
      startField="amount"
      problem={errors.root?.message}
      saving={isSubmitting}
      failure="The repayment could not be recorded."
      onSave={onSettle}
      onCancel={onCancel}
    >
      <div onChange={() => clearErrors()} className="grid items-start gap-3 sm:grid-cols-2">
        <Controller
          control={form.control}
          name="walletId"
          render={({ field: { onChange, ...field } }) => (
            <Select
              label={debt > 0 ? 'Into wallet' : 'From wallet'}
              options={walletOptions(wallets)}
              onChange={(walletId) => {
                onChange(walletId)
                // Ours sends no change event, which the form around it listens to.
                clearErrors()
              }}
              {...field}
            />
          )}
        />
        <TextField
          label={`Amount, ${currency}`}
          autoComplete="off"
          inputMode="decimal"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <Controller
          control={form.control}
          name="date"
          render={({ field: { onChange, ...field } }) => (
            <DateField
              label="Date"
              error={errors.date?.message}
              onChange={(date) => {
                onChange(date)
                // Nor does a day of the calendar.
                clearErrors()
              }}
              {...field}
            />
          )}
        />
        <TextField label="Note" autoComplete="off" {...register('note')} />
      </div>
    </DebtForm>
  )
}
