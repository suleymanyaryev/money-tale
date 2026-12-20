import { Archive, ArrowDown, ArrowUp, ArchiveRestore, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { IntegrityError, NameTakenError } from '@/db/integrity'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkWalletForm, type WalletDraft } from '../logic/wallet-form'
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
  // A field the user has not touched follows the stored wallet, which another tab may change.
  const [typed, setTyped] = useState<{ name?: string; currency?: CurrencyCode; balance?: string }>(
    {},
  )
  const name = typed.name ?? wallet?.name ?? ''
  const currency = typed.currency ?? wallet?.currency ?? mainCurrency
  // The balance is the opening balance until transactions exist.
  const balance = typed.balance ?? (wallet ? editableAmount(wallet.balance, wallet.currency) : '')
  const [errors, setErrors] = useState<{ name?: string; balance?: string }>({})
  const [failed, setFailed] = useState<string>()

  const submit = async () => {
    const result = checkWalletForm({ name, currency, balance })
    setErrors(result.ok ? {} : result.errors)
    setFailed(undefined)
    if (!result.ok) return
    try {
      await onSave(result.draft)
      setTyped({})
    } catch (error) {
      if (error instanceof NameTakenError) {
        setErrors({ name: 'Another wallet already has this name.' })
      } else if (error instanceof IntegrityError) {
        setFailed(error.message)
      } else {
        console.error('Could not save the wallet', error)
        setFailed('The wallet could not be saved. Try again.')
      }
    }
  }

  return (
    <form
      className="grid max-w-md gap-5"
      onChange={() => setErrors({})}
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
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
        value={name}
        error={errors.name}
        onChange={(event) => setTyped({ ...typed, name: event.target.value })}
      />
      <div className="grid grid-cols-[190px_minmax(0,1fr)] items-start gap-3">
        <Select
          label="Currency"
          value={currency}
          onChange={(event) => setTyped({ ...typed, currency: event.target.value as CurrencyCode })}
        >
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
          value={balance}
          error={errors.balance}
          onChange={(event) => setTyped({ ...typed, balance: event.target.value })}
        />
      </div>
      <p className="text-sm text-muted">
        The money in the wallet before its first transaction. The currency can’t change after that.
      </p>
      {failed && (
        <p role="alert" className="text-danger">
          {failed}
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
