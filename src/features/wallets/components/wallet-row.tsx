import type { KeyboardEvent } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { ListRow } from '@/shared/panes/list-row'
import { useChosenWallet } from '../stores/chosen-wallet'
import { Amount } from './amount'
import { chooseWallet } from '../utils/choose-wallet'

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
      <ListRow
        id={`wallet-${id}`}
        chosen={chosen}
        tabbable={tabbable}
        onChoose={() => chooseWallet(id)}
        onKeyDown={onKeyDown}
        className="min-h-13 gap-3 px-4 py-1"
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
      </ListRow>
    </li>
  )
}
