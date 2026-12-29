import { Controller, useForm } from 'react-hook-form'
import { checkResolver } from '@/shared/form/check-resolver'
import { saveForm } from '@/shared/form/save-form'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field-error'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkWalletForm, type WalletDraft, type WalletValues } from '../logic/wallet-form'
import type { WalletUses } from '../logic/wallet-uses'
import { WalletActionBar } from './wallet-action-bar'

export interface WalletFormProps {
  /** Missing for a new wallet. */
  wallet?: { name: string; currency: CurrencyCode; openingBalance: number }
  mainCurrency: CurrencyCode
  canMoveUp?: boolean
  canMoveDown?: boolean
  uses?: WalletUses
  onMove?: (direction: 'up' | 'down') => void
  onArchive?: () => void
  onDelete?: () => void
  onSave: (draft: WalletDraft) => Promise<void>
}

export function WalletForm({
  wallet,
  mainCurrency,
  canMoveUp,
  canMoveDown,
  uses,
  onMove,
  onArchive,
  onDelete,
  onSave,
}: WalletFormProps) {
  const stored: WalletValues = {
    name: wallet?.name ?? '',
    currency: wallet?.currency ?? mainCurrency,
    balance: wallet ? editableAmount(wallet.openingBalance, wallet.currency) : '',
  }
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<WalletValues, unknown, WalletDraft>({
    // A field the user has not touched follows the stored wallet, which another tab may change.
    values: stored,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkWalletForm),
    reValidateMode: 'onSubmit',
  })

  const submit = handleSubmit(async (draft) => {
    if (await saveForm(() => onSave(draft), 'The wallet could not be saved.', setError)) {
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    }
  })

  return (
    <form
      className="grid gap-5"
      onChange={() => clearErrors()}
      onSubmit={(event) => void submit(event)}
    >
      <TextField
        label="Name"
        autoFocus={!wallet}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid grid-cols-[190px_minmax(0,1fr)] items-start gap-3">
        <Controller
          control={control}
          name="currency"
          render={({ field: { onChange, ...field } }) => (
            <Select
              label="Currency"
              options={currencies.map(({ code, name }) => ({
                value: code,
                label: `${code}, ${name}`,
              }))}
              onChange={(code) => {
                onChange(code)
                clearErrors()
              }}
              {...field}
            />
          )}
        />
        {/* No `inputMode="decimal"`: that keypad has no minus key on an iPhone. */}
        <TextField
          label="Opening balance"
          autoComplete="off"
          placeholder="0.00"
          error={errors.balance?.message}
          {...register('balance')}
        />
      </div>
      <p className="text-sm text-muted">
        The money in the wallet before its first transaction. The currency can’t change after that.
      </p>
      {errors.root && <FieldError>{errors.root.message}</FieldError>}
      <div>
        <Button primary type="submit" busy={isSubmitting}>
          {wallet ? 'Save' : 'Add wallet'}
        </Button>
      </div>
      {wallet && (
        <WalletActionBar
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          uses={uses}
          onMove={onMove}
          onArchive={onArchive}
          onDelete={onDelete}
        />
      )}
    </form>
  )
}
