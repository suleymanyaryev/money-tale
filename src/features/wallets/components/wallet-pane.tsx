import { Archive, ArrowDown, ArrowUp, ArchiveRestore, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { IntegrityError, NameTakenError } from '@/db/integrity'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { checkResolver } from '@/shared/form/check-resolver'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkWalletForm, type WalletDraft, type WalletValues } from '../logic/wallet-form'
import { Amount } from './amount'

interface WalletPaneProps {
  /** Missing for a new wallet. */
  wallet?: { name: string; currency: CurrencyCode; balance: number; archived?: number }
  mainCurrency: CurrencyCode
  canMoveUp?: boolean
  canMoveDown?: boolean
  onMove?: (direction: 'up' | 'down') => void
  onArchive?: () => void
  onBringBack?: () => void
  onDelete?: () => void
  onSave: (draft: WalletDraft) => Promise<void>
}

/** Give it a new `key` for each wallet, so that the fields start again. */
export function WalletPane(props: WalletPaneProps) {
  const { wallet, onBringBack } = props
  if (!wallet?.archived) return <WalletForm {...props} />
  return (
    <div className="grid max-w-md gap-5">
      <div>
        <h2 className="text-lg font-bold">{wallet.name}</h2>
        <p className="mt-1 text-muted">Archived. It keeps its name and history.</p>
      </div>
      <div>
        <Button primary onClick={onBringBack}>
          <ArchiveRestore size={14} aria-hidden /> Bring back
        </Button>
      </div>
    </div>
  )
}

function WalletForm({
  wallet,
  mainCurrency,
  canMoveUp,
  canMoveDown,
  onMove,
  onArchive,
  onDelete,
  onSave,
}: WalletPaneProps) {
  const stored: WalletValues = {
    name: wallet?.name ?? '',
    currency: wallet?.currency ?? mainCurrency,
    balance: wallet ? editableAmount(wallet.balance, wallet.currency) : '',
  }
  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<WalletValues, unknown, WalletDraft>({
    // A field the user has not touched follows the stored wallet, which another tab may change.
    // The balance is the opening balance until transactions exist.
    values: stored,
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    resolver: checkResolver(checkWalletForm),
    reValidateMode: 'onSubmit',
  })

  const submit = handleSubmit(async (draft) => {
    try {
      await onSave(draft)
      // `resetOptions` apply here too, so the typed text is dropped on purpose. The compiler keeps
      // each field's `register` result, so the fields have to keep their refs.
      reset(undefined, { keepDirtyValues: false, keepFieldsRef: true })
    } catch (error) {
      if (error instanceof NameTakenError) {
        setError('name', { message: 'Another wallet already has this name.' })
      } else if (error instanceof IntegrityError) {
        setError('root', { message: error.message })
      } else {
        console.error('Could not save the wallet', error)
        setError('root', { message: 'The wallet could not be saved. Try again.' })
      }
    }
  })

  return (
    <form
      className="grid max-w-md gap-5"
      onChange={() => clearErrors(['name', 'balance'])}
      onSubmit={(event) => void submit(event)}
    >
      <div>
        <h2 className="text-lg font-bold">{wallet?.name ?? 'New wallet'}</h2>
        {wallet && (
          <p className="mt-1 text-3xl font-bold">
            <Amount minor={wallet.balance} currency={wallet.currency} />
          </p>
        )}
      </div>
      <TextField
        label="Name"
        autoFocus={!wallet}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="grid grid-cols-[190px_minmax(0,1fr)] items-start gap-3">
        {/* Without `defaultValue` the select reads as edited and keeps its first option on mount. */}
        <Select label="Currency" defaultValue={stored.currency} {...register('currency')}>
          {currencies.map(({ code, name: currencyName }) => (
            <option key={code} value={code}>
              {code}, {currencyName}
            </option>
          ))}
        </Select>
        <TextField
          label="Opening balance"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          error={errors.balance?.message}
          {...register('balance')}
        />
      </div>
      <p className="text-sm text-muted">
        The money in the wallet before its first transaction. The currency can’t change after that.
      </p>
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <div>
        <Button primary type="submit">
          {wallet ? 'Save' : 'Add wallet'}
        </Button>
      </div>
      {wallet && (
        <div className="flex flex-wrap gap-2 border-t border-edge pt-5">
          <Button disabled={!canMoveUp} onClick={() => onMove?.('up')}>
            <ArrowUp size={14} aria-hidden /> Move up
          </Button>
          <Button disabled={!canMoveDown} onClick={() => onMove?.('down')}>
            <ArrowDown size={14} aria-hidden /> Move down
          </Button>
          <Button onClick={onArchive}>
            <Archive size={14} aria-hidden /> Archive
          </Button>
          <Button onClick={onDelete}>
            <Trash2 size={14} aria-hidden /> Delete
          </Button>
        </div>
      )}
    </form>
  )
}
