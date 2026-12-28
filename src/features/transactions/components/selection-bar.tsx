import { X } from 'lucide-react'
import { countText } from '@/shared/lib/count-text'
import { signedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { matchesTotal } from '../logic/matches-total'
import { deleteSelection } from '../utils/delete-selection'
import { leaveSelectionBar, openSelection } from '../utils/select-rows'

interface SelectionBarProps {
  rows: Parameters<typeof matchesTotal>[0]
  /** The wallet the list shows, or all wallets when undefined. */
  walletId: string | undefined
  wallets: Map<string, { currency: CurrencyCode }>
  mainCurrency: CurrencyCode
}

/** On a phone, where the pane of the selection is not beside the list. */
export function SelectionBar({ rows, walletId, wallets, mainCurrency }: SelectionBarProps) {
  const { count, net } = matchesTotal(rows, !walletId)
  const currency = walletId ? wallets.get(walletId)!.currency : mainCurrency

  return (
    <div
      role="group"
      aria-label="Selection"
      className="-mx-3.5 -mt-3.5 flex items-center gap-2 border-b border-edge bg-surface px-3.5 py-2.5"
    >
      <Button
        aria-label="Clear selection"
        className="w-11 justify-center px-0"
        onClick={leaveSelectionBar}
      >
        <X size={18} aria-hidden />
      </Button>
      <p className="min-w-0 flex-1 leading-tight">
        <b className="block">{countText(count)} selected</b>{' '}
        <span className="text-[13px] tabular-nums">{signedAmount(net, currency)}</span>
      </p>
      <Button primary disabled={count === 0} onClick={openSelection}>
        Change
      </Button>
      <Button disabled={count === 0} onClick={() => void deleteSelection()}>
        Delete
      </Button>
    </div>
  )
}
