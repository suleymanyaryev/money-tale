import type { KeyboardEvent } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { enterRow } from '@/shared/panes/list-panes'
import { useChosenWallet } from '../stores/chosen-wallet'
import { focusWallet } from '../utils/focus-wallet'
import { WalletRow, type PricedWallet } from './wallet-row'

interface WalletListProps {
  wallets: PricedWallet[]
  mainCurrency: CurrencyCode
}

export function WalletList({ wallets, mainCurrency }: WalletListProps) {
  const chosenId = useChosenWallet((state) => state.chosen)
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = wallets.some(({ id }) => id === chosenId) ? chosenId : wallets[0]?.id
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      enterRow(useChosenWallet.getState().chosen === wallets[index]!.id, () =>
        useChosenWallet.setState({ chosen: wallets[index]!.id }),
      )
      return
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    // Alt + arrows move the wallet, a command of its own.
    if (!step || event.altKey) {
      return
    }
    event.preventDefault()
    const next = wallets[index + step]
    if (!next) {
      return
    }
    useChosenWallet.setState({ chosen: next.id })
    focusWallet(next.id)
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {wallets.map((wallet, index) => (
        <WalletRow
          key={wallet.id}
          wallet={wallet}
          mainCurrency={mainCurrency}
          tabbable={wallet.id === tabbableId}
          onKeyDown={(event) => onKeyDown(event, index)}
        />
      ))}
    </ul>
  )
}
