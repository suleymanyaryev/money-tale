import type { KeyboardEvent } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { useChosenWallet } from '../stores/chosen-wallet'
import { focusWallet } from '../utils/focus-wallet'
import { Amount } from './amount'

interface WalletListProps {
  wallets: {
    id: string
    name: string
    currency: CurrencyCode
    balance: number
    value?: number
    rate?: number
  }[]
  mainCurrency: CurrencyCode
}

export function WalletList({ wallets, mainCurrency }: WalletListProps) {
  const chosen = useChosenWallet((state) => state.chosen)

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    // Alt + arrows move the wallet, a command of its own.
    if (!step || event.altKey) return
    event.preventDefault()
    const next = wallets[index + step]
    if (!next) return
    useChosenWallet.setState({ chosen: next.id })
    focusWallet(next.id)
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {wallets.map(({ id, name, currency, balance, value, rate }, index) => (
        <li key={id} className="border-b border-edge last:border-0">
          <button
            id={`wallet-${id}`}
            type="button"
            aria-pressed={id === chosen}
            onClick={(event) => {
              // Safari does not focus a button when it is clicked, and the arrows need the focus.
              event.currentTarget.focus()
              useChosenWallet.setState({ chosen: id })
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            className="flex min-h-13 w-full items-center gap-3 px-4 py-1 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]"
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
      ))}
    </ul>
  )
}
