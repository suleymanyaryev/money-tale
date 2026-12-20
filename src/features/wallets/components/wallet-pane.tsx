import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { IntegrityError } from '@/db/integrity'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { TextField } from '@/shared/ui/text-field'
import { checkWalletForm } from '../logic/wallet-form'
import { Amount } from './amount'

interface WalletPaneProps {
  /** Missing for a new wallet. */
  wallet?: { name: string; currency: CurrencyCode; balance: number }
  mainCurrency: CurrencyCode
  canMoveUp?: boolean
  canMoveDown?: boolean
  onMove?: (direction: 'up' | 'down') => void
  onSave: (draft: { name: string; currency: CurrencyCode; openingBalance: number }) => Promise<void>
}

/** Give it a new `key` for each wallet, so that the fields start again. */
export function WalletPane({
  wallet,
  mainCurrency,
  canMoveUp,
  canMoveDown,
  onMove,
  onSave,
}: WalletPaneProps) {
  const [name, setName] = useState(wallet?.name ?? '')
  const [currency, setCurrency] = useState(wallet?.currency ?? mainCurrency)
  // The balance is the opening balance until transactions exist.
  const [balance, setBalance] = useState(() =>
    wallet ? editableAmount(wallet.balance, wallet.currency) : '',
  )
  const [errors, setErrors] = useState<{ name?: string; balance?: string }>({})
  const [failed, setFailed] = useState(false)

  const submit = async () => {
    const result = checkWalletForm({ name, currency, balance })
    setErrors(result.ok ? {} : result.errors)
    setFailed(false)
    if (!result.ok) return
    try {
      await onSave(result.draft)
    } catch (error) {
      if (error instanceof IntegrityError) {
        setErrors({ name: 'Another wallet already has this name.' })
      } else {
        console.error('Could not save the wallet', error)
        setFailed(true)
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
        onChange={(event) => setName(event.target.value)}
      />
      <div className="grid grid-cols-[190px_minmax(0,1fr)] items-start gap-3">
        <Select
          label="Currency"
          value={currency}
          onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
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
          onChange={(event) => setBalance(event.target.value)}
        />
      </div>
      <p className="text-sm text-muted">
        The money in the wallet before its first transaction. The currency can’t change after that.
      </p>
      {failed && (
        <p role="alert" className="text-danger">
          The wallet could not be saved. Try again.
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
        </div>
      )}
    </form>
  )
}
