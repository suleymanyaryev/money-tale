import { ChevronDown, ChevronRight, ReceiptText } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { receiptStop, type ReceiptEntry } from '../logic/day-entries'
import { signedAmount } from '@/shared/money/amount-text'
import type { Named } from '@/shared/names/named'
import { linesText, receiptName } from '../logic/receipt-text'
import { useList } from '../stores/list'
import { noteReceiptRow } from '../utils/fold-receipt'
import { isSelectClick } from '../logic/selection'
import { SelectableRow } from './selectable-row'

interface ReceiptRowProps {
  receipt: ReceiptEntry
  shops: Named[]
  currency: CurrencyCode
  tabbable: boolean
  /** Of its listed lines. Undefined while not selecting. */
  selected: boolean | 'some' | undefined
  onSelect: (isRange: boolean) => void
  onFold: (id: string, unfolded: boolean) => void
  /** The rows of its lines. */
  children: ReactNode
}

export function ReceiptRow({
  receipt,
  shops,
  currency,
  tabbable,
  selected,
  onSelect,
  onFold,
  children,
}: ReceiptRowProps) {
  const { id, shopId, lines, total, open, unfolded } = receipt
  const Arrow = unfolded ? ChevronDown : ChevronRight
  // Once it leaves the list, with its month or its last line, the keyboard is not on it.
  useEffect(
    () => () =>
      useList.setState(({ receiptRow }) => ({
        receiptRow: receiptRow === id ? undefined : receiptRow,
      })),
    [id],
  )

  return (
    <SelectableRow
      stop={receiptStop(id)}
      checked={selected}
      onSelect={onSelect}
      below={
        unfolded && (
          <ul className="ml-7 rounded-br-[inherit] border-l-2 border-dashed border-field">
            {children}
          </ul>
        )
      }
    >
      <button
        type="button"
        id={receiptStop(id)}
        aria-expanded={unfolded}
        tabIndex={tabbable ? 0 : -1}
        onFocus={() => noteReceiptRow(id)}
        onClick={(event) => {
          if (isSelectClick(event)) {
            onSelect(event.shiftKey)
          } else {
            onFold(id, !unfolded)
          }
          // Safari does not focus a button when it is clicked.
          event.currentTarget.focus()
        }}
        className="grid w-full grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-2 rounded-br-[inherit] px-3.5 py-1.5 text-left first:rounded-bl-[inherit] -outline-offset-2 hover:bg-tint"
      >
        <span className="grid size-8 place-content-center rounded-lg border border-field">
          <ReceiptText size={18} aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{receiptName(shopId, shops)}</span>{' '}
          <span className="flex items-center gap-1 text-[13px] text-muted">
            <Arrow size={13} aria-hidden />
            {linesText(lines.length)}
            {open && ', open'}
          </span>
        </span>{' '}
        <span className={cn('tabular-nums', total > 0 ? 'text-good' : 'text-danger')}>
          {signedAmount(total, currency)}
        </span>
      </button>
    </SelectableRow>
  )
}
