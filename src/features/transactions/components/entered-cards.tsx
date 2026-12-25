import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Kbd } from '@/shared/ui/kbd'
import { useTakeFocus } from '../hooks/use-take-focus'
import type { GridRow } from '../logic/cell-value'
import { dayHeading, shiftDay } from '../logic/days'
import { setDate } from '../utils/add-pane-settings'
import { dateFieldId } from '../utils/grid-selection'
import { isDebt } from '../logic/is-debt'

interface EnteredCardsProps {
  /** Every wallet, archived ones too, because an entered row may sit in one. */
  wallets: { id: string; currency: CurrencyCode }[]
  date: string
  /** The total is in its currency. */
  walletId: string
  /** The entered rows that are saved. */
  rows: GridRow[]
}

export function EnteredCards({ wallets, date, walletId, rows }: EnteredCardsProps) {
  useTakeFocus('cards', dateFieldId)
  const wallet = wallets.find(({ id }) => id === walletId)!
  // As in the totals of the list, a debt is no spending, and of a transfer only the fee is.
  const outRows = rows.flatMap((row) => {
    if (row.transfer) {
      return row.transfer.fee ?? []
    }
    if (isDebt(row)) {
      return []
    }
    return row.amount! < 0 || row.refund ? row : []
  })
  const sameCurrency = outRows.filter(
    (row) => wallets.find(({ id }) => id === row.walletId)?.currency === wallet.currency,
  )
  const out = sameCurrency.reduce((sum, row) => sum - row.amount!, 0)
  const left = outRows.length - sameCurrency.length

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] px-5 pt-4 pb-3">
      <div className="rounded-xl border border-edge bg-surface px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <label htmlFor={dateFieldId}>Date for all</label>
          <span className="flex items-center gap-1">
            <Kbd shortcut="alt+[" />
            <Kbd shortcut="alt+]" />
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => void setDate(shiftDay(date, -1))}
            className="grid size-8 place-items-center rounded-ui border border-field hover:bg-tint"
          >
            <ChevronLeft size={14} aria-hidden />
          </button>
          <b className="flex-1 text-center text-lg">{dayHeading(date)}</b>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => void setDate(shiftDay(date, 1))}
            className="grid size-8 place-items-center rounded-ui border border-field hover:bg-tint"
          >
            <ChevronRight size={14} aria-hidden />
          </button>
        </div>
        <input
          id={dateFieldId}
          // eslint-disable-next-line no-restricted-syntax -- Ticket 05 of the interface backlog replaces it.
          type="date"
          value={date}
          onChange={(event) => event.target.value && void setDate(event.target.value)}
          className="mt-2 w-[130px] rounded-ui border border-field bg-surface px-2"
        />
      </div>

      <div className="grid min-w-32 content-between rounded-xl border border-dashed border-field px-3.5 py-2.5">
        <span className="text-xs text-muted">Just entered</span>
        <b className="text-lg">
          {rows.length}{' '}
          <span className="text-sm font-normal text-muted">
            {rows.length === 1 ? 'line' : 'lines'}
          </span>
        </b>
        <span className="tabular-nums">
          {formatAmount(out, wallet.currency)} {wallet.currency} out
        </span>
        {left > 0 && (
          <span className="text-xs text-muted">{left} in another currency, not counted</span>
        )}
      </div>
    </div>
  )
}
