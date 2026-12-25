import type { KeyboardEvent } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { useChosenWallet } from '../stores/chosen-wallet'
import { Amount } from './amount'

/** A wallet with its value in the main currency, when it has a rate. */
export interface PricedWallet {
  id: string
  name: string
  currency: CurrencyCode
  balance: number
  value?: number
  rate?: number
}

interface WalletRowProps {
  wallet: PricedWallet
  mainCurrency: CurrencyCode
  tabbable: boolean
  onKeyDown: (event: KeyboardEvent) => void
}

export function WalletRow({
  wallet: { id, name, currency, balance, value, rate },
  mainCurrency,
  tabbable,
  onKeyDown,
}: WalletRowProps) {
  const chosen = useChosenWallet((state) => state.chosen === id)

  return (
    <li className="border-b border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] last:border-0">
      <button
        id={`wallet-${id}`}
        type="button"
        aria-pressed={chosen}
        tabIndex={tabbable ? 0 : -1}
        onClick={(event) => {
          // Safari does not focus a button when it is clicked, and the arrows need the focus.
          event.currentTarget.focus()
          useChosenWallet.setState({ chosen: id })
        }}
        onKeyDown={onKeyDown}
        className="flex min-h-13 w-full items-center gap-3 rounded-[inherit] px-4 py-1 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]"
      >
        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
        <span className="text-right">
          <span className="block">
            <Amount minor={balance} currency={currency} />
          </span>
          {currency !== mainCurrency && (
            <span className="block text-sm text-muted tabular-nums">
              {value === undefined ? (
                'no rate'
              ) : (
                <>
                  <Amount minor={value} currency={mainCurrency} /> at {rate}
                </>
              )}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
