import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { categoryChoices, type StoredCategory } from '@/features/categories'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { checkResolver } from '@/shared/form/check-resolver'
import { unsignedAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import type { Balance } from '../logic/balance-words'
import { checkForgiveForm, type ForgiveValues } from '../logic/forgive-form'
import { useOpenForm } from '../stores/open-form'

interface ForgiveFormProps {
  balance: Balance
  /** The active wallets of the currency of the balance. */
  wallets: { id: string; name: string }[]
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
  const kind = debt > 0 ? 'expense' : 'income'
  const open = useOpenForm((state) => state.open)
  const defaultValues = { categoryId: '', walletId: wallets[0]?.id ?? '', note: 'Forgiven' }
  const categoryRef = useRef<HTMLSelectElement>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgiveValues, unknown, ForgiveValues>({
    defaultValues,
    resolver: checkResolver(checkForgiveForm),
    reValidateMode: 'onSubmit',
  })

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  // The form's own `setFocus` waits for a timer, which could take the focus back after Esc.
  useEffect(() => categoryRef.current?.focus(), [open])

  const submit = handleSubmit(async (values) => {
    try {
      await onForgive(values)
    } catch (error) {
      if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error('Could not forgive the debt', error)
        setError('root', { message: 'The debt could not be forgiven. Try again.' })
      }
    }
  })

  const { ref: registerCategory, ...category } = register('categoryId')
  const title = `Forgive the rest: ${unsignedAmount(debt, currency)}`
  const problem = errors.categoryId ?? errors.root
  return (
    <form
      aria-label={title}
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onCancel()
        } else if (event.key === 'Enter' && event.target instanceof HTMLSelectElement) {
          // Not every browser submits a form from a select.
          event.preventDefault()
          event.currentTarget.requestSubmit()
        }
      }}
      className="mt-2 grid gap-3 rounded-xl border border-edge bg-surface p-3 text-sm"
    >
      <h3 className="font-semibold">{title}</h3>
      <p className="text-muted">
        Closes the debt and counts it as {debt > 0 ? 'an expense' : 'income'}. No wallet changes.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          ref={(select) => {
            registerCategory(select)
            categoryRef.current = select
          }}
          label="Category"
          defaultValue=""
          aria-invalid={errors.categoryId ? true : undefined}
          {...category}
        >
          <option value="" disabled>
            Choose {debt > 0 ? 'an expense' : 'an income'} category
          </option>
          {categoryChoices(categories, kind).map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
        <Select label="Wallet" defaultValue={defaultValues.walletId} {...register('walletId')}>
          {wallets.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <TextField label="Note" autoComplete="off" {...register('note')} />
      {problem && (
        <p role="alert" className="text-danger">
          {problem.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button primary type="submit" disabled={isSubmitting}>
          Forgive
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
        <span className="text-xs text-muted">Enter saves, Esc cancels.</span>
      </div>
    </form>
  )
}
