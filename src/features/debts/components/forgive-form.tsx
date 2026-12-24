import { Controller, useForm } from 'react-hook-form'
import { categoryChoices, type StoredCategory } from '@/features/categories'
import { checkResolver } from '@/shared/form/check-resolver'
import { unsignedAmount } from '@/shared/money/amount-text'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { walletOptions, type DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import { checkForgiveForm, type ForgiveValues } from '../logic/forgive-form'
import { DebtForm } from './debt-form'

interface ForgiveFormProps {
  balance: Balance
  /** The active wallets of the currency of the balance. */
  wallets: DebtWallet[]
  categories: StoredCategory[]
  onForgive: (values: ForgiveValues) => Promise<void>
  onCancel: () => void
}

export function ForgiveForm({
  balance: { currency, debt },
  wallets,
  categories,
  onForgive,
  onCancel,
}: ForgiveFormProps) {
  const defaultValues = { categoryId: '', walletId: wallets[0]?.id ?? '', note: 'Forgiven' }
  const form = useForm<ForgiveValues, unknown, ForgiveValues>({
    defaultValues,
    resolver: checkResolver(checkForgiveForm),
    reValidateMode: 'onSubmit',
  })
  const {
    register,
    formState: { errors, isSubmitting },
  } = form

  return (
    <DebtForm
      form={form}
      title={`Forgive the rest: ${unsignedAmount(debt, currency)}`}
      submitLabel="Forgive"
      startField="categoryId"
      problem={(errors.categoryId ?? errors.root)?.message}
      saving={isSubmitting}
      failure="The debt could not be forgiven."
      onSave={onForgive}
      onCancel={onCancel}
      className="text-sm"
    >
      <p className="text-muted">
        Closes the debt and counts it as {debt > 0 ? 'an expense' : 'income'}. No wallet changes.
      </p>
      <div
        onKeyDown={(event) => {
          if (
            event.key !== 'Enter' ||
            !(event.target as HTMLElement).matches('select, [role="combobox"]')
          ) {
            return
          }
          // The form starts here, and its Enter saves. Ours would open, and not every browser
          // submits a form from its own select.
          event.preventDefault()
          event.currentTarget.closest('form')!.requestSubmit()
        }}
        className="grid gap-3 sm:grid-cols-2"
      >
        <Controller
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <Select
              label="Category"
              placeholder={`Choose ${debt > 0 ? 'an expense' : 'an income'} category`}
              options={categoryChoices(categories, debt > 0 ? 'expense' : 'income').map(
                ({ id, label }) => ({ value: id, label }),
              )}
              aria-invalid={errors.categoryId ? true : undefined}
              {...field}
            />
          )}
        />
        <Controller
          control={form.control}
          name="walletId"
          render={({ field }) => (
            <Select label="Wallet" options={walletOptions(wallets)} {...field} />
          )}
        />
      </div>
      <TextField label="Note" autoComplete="off" {...register('note')} />
    </DebtForm>
  )
}
