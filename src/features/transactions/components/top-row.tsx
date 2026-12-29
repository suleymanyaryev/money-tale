import { ChevronLeft, ChevronRight } from 'lucide-react'
import { shortcutLabel } from '@/shared/commands/shortcut'
import type { CurrencyCode } from '@/shared/money/currencies'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { DateButton } from '@/shared/ui/date-button'
import { Kbd } from '@/shared/ui/kbd'
import { useTakeFocus } from '../hooks/use-take-focus'
import type { GridRow } from '../logic/cell-value'
import { shiftDay } from '../logic/days'
import { isDebt } from '../logic/is-debt'
import { setDate } from '../utils/add-pane-settings'
import { clearEntered } from '../utils/entered-actions'
import { topDateId } from '../utils/grid-selection'

interface TopRowProps {
  /** Every wallet, archived ones too, because an entered row may sit in one. */
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  date: string
  /** Where a new transaction or receipt goes. The total is in its currency. */
  walletId: string
  /** The entered rows that are saved. Undefined until they are read. */
  rows: GridRow[] | undefined
}

const arrowClass =
  'grid size-11 place-items-center rounded-ui border border-field bg-surface hover:bg-tint lg:size-8'

function totalText(rows: GridRow[], wallets: TopRowProps['wallets'], currency: CurrencyCode) {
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
    (row) => wallets.find(({ id }) => id === row.walletId)?.currency === currency,
  )
  const out = sameCurrency.reduce((sum, row) => sum - row.amount!, 0)
  const left = outRows.length - sameCurrency.length
  return [
    `${rows.length} entered`,
    `${minusOnlyAmount(out, currency)} out`,
    ...(left > 0 ? [`${left} in another currency`] : []),
  ].join(' · ')
}

export function TopRow({ wallets, date, walletId, rows }: TopRowProps) {
  useTakeFocus('top-row', topDateId)
  const wallet = wallets.find(({ id }) => id === walletId)!
  const total = rows && totalText(rows, wallets, wallet.currency)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous day"
          title={`Previous day (${shortcutLabel('alt+[')})`}
          onClick={() => void setDate(shiftDay(date, -1))}
          className={arrowClass}
        >
          <ChevronLeft size={14} aria-hidden />
        </button>
        <DateButton
          id={topDateId}
          label="Date for all"
          value={date}
          onChange={(day) => day && void setDate(day)}
        />
        <button
          type="button"
          aria-label="Next day"
          title={`Next day (${shortcutLabel('alt+]')})`}
          onClick={() => void setDate(shiftDay(date, 1))}
          className={arrowClass}
        >
          <ChevronRight size={14} aria-hidden />
        </button>
      </div>
      <div className="flex min-w-0 items-center gap-x-3">
        <span className="min-w-0 tabular-nums">
          <span>{wallet.name}</span>
          {total && (
            <>
              {' '}
              · <span>{total}</span>
            </>
          )}
        </span>
        <Button onClick={clearEntered}>
          Clear <Kbd shortcut="alt+c" />
        </Button>
      </div>
    </div>
  )
}
